const admin = require("firebase-admin");
const path = require("path");
const fs = require("fs");

// Support base64-encoded service account for cloud deployment
if (process.env.FIREBASE_SERVICE_ACCOUNT_BASE64) {
  const serviceAccount = JSON.parse(
    Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, "base64").toString()
  );
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  }
} else {
  const serviceAccountPath = path.join(__dirname, "../../serviceAccountKey.json");
  if (fs.existsSync(serviceAccountPath)) {
    const serviceAccount = require(serviceAccountPath);
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    }
  } else {
    console.warn("WARNING: No Firebase service account found. Firebase features will not work.");
    if (!admin.apps.length) {
      admin.initializeApp();
    }
  }
}

module.exports = admin;
