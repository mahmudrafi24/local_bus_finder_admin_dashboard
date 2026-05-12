const Route = require("../models/Route");
const AdminLog = require("../models/AdminLog");
const admin = require("../config/firebase");
const db = admin.firestore();

// GET all approved routes with pagination
exports.getRoutes = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = "" } = req.query;
    const query = search
      ? { busName: { $regex: search, $options: "i" }, isApproved: true }
      : { isApproved: true };

    const [routes, total] = await Promise.all([
      Route.find(query).skip((page - 1) * limit).limit(Number(limit)).sort({ busName: 1 }),
      Route.countDocuments(query),
    ]);

    res.json({ routes, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET single route
exports.getRoute = async (req, res) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) return res.status(404).json({ error: "Not found" });
    res.json(route);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST create route (syncs to Firestore)
exports.createRoute = async (req, res) => {
  try {
    const { busName, busNameBn, stops } = req.body;
    const route = await Route.create({ busName, busNameBn, stops, createdBy: req.user.uid });

    // Sync to Firestore
    const ref = db.collection("routes").doc();
    await ref.set({
      busName, stops,
      busNameBn: busNameBn || "",
      startPoint: stops[0],
      endPoint: stops[stops.length - 1],
      isApproved: true,
      createdBy: "admin",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    route.firestoreId = ref.id;
    await route.save();

    await AdminLog.create({
      action: "create_route",
      performedBy: req.user.uid,
      targetId: route._id,
      targetType: "Route",
      details: { busName },
    });

    res.status(201).json(route);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// PUT update route (syncs to Firestore)
exports.updateRoute = async (req, res) => {
  try {
    const route = await Route.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!route) return res.status(404).json({ error: "Not found" });

    if (route.firestoreId) {
      await db.collection("routes").doc(route.firestoreId).update({
        busName: route.busName,
        busNameBn: route.busNameBn || "",
        stops: route.stops,
        startPoint: route.stops[0],
        endPoint: route.stops[route.stops.length - 1],
      });
    }

    await AdminLog.create({
      action: "update_route",
      performedBy: req.user.uid,
      targetId: route._id,
      targetType: "Route",
      details: { busName: route.busName },
    });

    res.json(route);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// DELETE route (syncs to Firestore)
exports.deleteRoute = async (req, res) => {
  try {
    const route = await Route.findByIdAndDelete(req.params.id);
    if (!route) return res.status(404).json({ error: "Not found" });

    if (route.firestoreId) {
      await db.collection("routes").doc(route.firestoreId).delete();
    }

    await AdminLog.create({
      action: "delete_route",
      performedBy: req.user.uid,
      targetId: route._id,
      targetType: "Route",
      details: { busName: route.busName },
    });

    res.json({ message: "Deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET stats for dashboard
exports.getStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalRoutes, pendingCount, approvedToday] = await Promise.all([
      Route.countDocuments({ isApproved: true }),
      require("../models/PendingRoute").countDocuments({ status: "pending" }),
      Route.countDocuments({ createdAt: { $gte: today } }),
    ]);

    res.json({ totalRoutes, pending: pendingCount, approvedToday });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
