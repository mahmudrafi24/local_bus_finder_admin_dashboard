require("dotenv").config({ path: require("path").join(__dirname, "../backend/.env") });
const admin = require("../backend/src/config/firebase");

async function setAdminClaim(uid) {
  if (!uid || uid === "PASTE_ADMIN_UID_HERE") {
    console.error("Please provide a valid Firebase UID.");
    console.log("Usage: node scripts/setAdminClaim.js <FIREBASE_UID>");
    process.exit(1);
  }

  try {
    await admin.auth().setCustomUserClaims(uid, { admin: true });
    console.log(`Admin claim set for UID: ${uid}`);

    // Verify
    const user = await admin.auth().getUser(uid);
    console.log(`Verified: ${user.email} is now admin:`, user.customClaims);
  } catch (error) {
    console.error("Error setting admin claim:", error.message);
    process.exit(1);
  }

  process.exit(0);
}

// Accept UID from command line argument or hardcode below
const uid = process.argv[2] || "PASTE_ADMIN_UID_HERE";
setAdminClaim(uid);
