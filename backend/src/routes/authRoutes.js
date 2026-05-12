const express = require("express");
const router = express.Router();
const admin = require("../config/firebase");

// POST verify token and return user info + admin status
router.post("/verify", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing token" });
  }
  const token = authHeader.split(" ")[1];
  try {
    const decoded = await admin.auth().verifyIdToken(token);
    const user = await admin.auth().getUser(decoded.uid);
    res.json({
      uid: decoded.uid,
      email: decoded.email,
      isAdmin: decoded.admin || false,
      displayName: user.displayName || "",
      photoURL: user.photoURL || "",
    });
  } catch (error) {
    res.status(401).json({ error: "Invalid token" });
  }
});

module.exports = router;
