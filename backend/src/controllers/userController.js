const admin = require("../config/firebase");
const AdminLog = require("../models/AdminLog");

// GET list users from Firebase Auth
exports.getUsers = async (req, res) => {
  try {
    const { pageToken, limit = 20 } = req.query;
    const listResult = pageToken
      ? await admin.auth().listUsers(Number(limit), pageToken)
      : await admin.auth().listUsers(Number(limit));

    const users = listResult.users.map(user => ({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || "",
      photoURL: user.photoURL || "",
      disabled: user.disabled,
      emailVerified: user.emailVerified,
      creationTime: user.metadata.creationTime,
      lastSignInTime: user.metadata.lastSignInTime,
      isAdmin: user.customClaims?.admin || false,
    }));

    res.json({
      users,
      pageToken: listResult.pageToken || null,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET single user
exports.getUser = async (req, res) => {
  try {
    const user = await admin.auth().getUser(req.params.uid);
    res.json({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || "",
      photoURL: user.photoURL || "",
      disabled: user.disabled,
      emailVerified: user.emailVerified,
      creationTime: user.metadata.creationTime,
      lastSignInTime: user.metadata.lastSignInTime,
      isAdmin: user.customClaims?.admin || false,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// PUT toggle admin claim
exports.toggleAdmin = async (req, res) => {
  try {
    const { uid } = req.params;
    const user = await admin.auth().getUser(uid);
    const isAdmin = user.customClaims?.admin || false;

    await admin.auth().setCustomUserClaims(uid, { admin: !isAdmin });

    await AdminLog.create({
      action: isAdmin ? "remove_admin" : "grant_admin",
      performedBy: req.user.uid,
      targetId: uid,
      targetType: "User",
    });

    res.json({ message: `Admin ${isAdmin ? "removed" : "granted"}`, isAdmin: !isAdmin });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// PUT disable/enable user
exports.toggleDisable = async (req, res) => {
  try {
    const { uid } = req.params;
    const user = await admin.auth().getUser(uid);

    await admin.auth().updateUser(uid, { disabled: !user.disabled });

    await AdminLog.create({
      action: user.disabled ? "enable_user" : "disable_user",
      performedBy: req.user.uid,
      targetId: uid,
      targetType: "User",
    });

    res.json({ message: `User ${user.disabled ? "enabled" : "disabled"}`, disabled: !user.disabled });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET user count
exports.getUserCount = async (req, res) => {
  try {
    // Firebase doesn't have a direct count API, so we iterate
    let count = 0;
    let pageToken;
    do {
      const result = pageToken
        ? await admin.auth().listUsers(1000, pageToken)
        : await admin.auth().listUsers(1000);
      count += result.users.length;
      pageToken = result.pageToken;
    } while (pageToken);

    res.json({ totalUsers: count });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
