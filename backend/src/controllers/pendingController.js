const PendingRoute = require("../models/PendingRoute");
const Route = require("../models/Route");
const AdminLog = require("../models/AdminLog");
const admin = require("../config/firebase");
const db = admin.firestore();

// GET pending queue
exports.getPending = async (req, res) => {
  try {
    const { status = "pending" } = req.query;
    const pending = await PendingRoute.find({ status }).sort({ submittedAt: -1 });
    res.json(pending);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET single pending route
exports.getPendingById = async (req, res) => {
  try {
    const pending = await PendingRoute.findById(req.params.id);
    if (!pending) return res.status(404).json({ error: "Not found" });
    res.json(pending);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST approve — moves pending → approved routes
exports.approve = async (req, res) => {
  try {
    const pending = await PendingRoute.findById(req.params.id);
    if (!pending) return res.status(404).json({ error: "Not found" });
    if (pending.status !== "pending") return res.status(400).json({ error: "Already reviewed" });

    // Create approved route in MongoDB
    const route = await Route.create({
      busName: pending.busName,
      busNameBn: pending.busNameBn || "",
      stops: pending.stops,
      createdBy: pending.submittedBy,
    });

    // Sync to Firestore: add to routes collection
    const routeRef = db.collection("routes").doc();
    await routeRef.set({
      busName: pending.busName,
      busNameBn: pending.busNameBn || "",
      stops: pending.stops,
      startPoint: pending.stops[0],
      endPoint: pending.stops[pending.stops.length - 1],
      isApproved: true,
      createdBy: pending.submittedBy,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Update pending status in Firestore
    if (pending.firestoreId) {
      await db.collection("pending_routes").doc(pending.firestoreId).update({
        status: "approved",
      });
    }

    // Update MongoDB pending status
    pending.status = "approved";
    pending.reviewedBy = req.user.uid;
    pending.reviewedAt = new Date();
    await pending.save();

    route.firestoreId = routeRef.id;
    await route.save();

    await AdminLog.create({
      action: "approve_route",
      performedBy: req.user.uid,
      targetId: pending._id,
      targetType: "PendingRoute",
      details: { busName: pending.busName },
    });

    res.json({ message: "Approved", route });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST reject
exports.reject = async (req, res) => {
  try {
    const { note = "" } = req.body;
    const pending = await PendingRoute.findById(req.params.id);
    if (!pending) return res.status(404).json({ error: "Not found" });
    if (pending.status !== "pending") return res.status(400).json({ error: "Already reviewed" });

    pending.status = "rejected";
    pending.reviewedBy = req.user.uid;
    pending.reviewedAt = new Date();
    pending.reviewNote = note;
    await pending.save();

    if (pending.firestoreId) {
      await db.collection("pending_routes").doc(pending.firestoreId).update({
        status: "rejected",
      });
    }

    await AdminLog.create({
      action: "reject_route",
      performedBy: req.user.uid,
      targetId: pending._id,
      targetType: "PendingRoute",
      details: { busName: pending.busName, note },
    });

    res.json({ message: "Rejected", pending });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
