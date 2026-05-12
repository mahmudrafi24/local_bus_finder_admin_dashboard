const express = require("express");
const router = express.Router();
const controller = require("../controllers/pendingController");

router.get("/",           controller.getPending);
router.get("/:id",        controller.getPendingById);
router.post("/:id/approve", controller.approve);
router.post("/:id/reject",  controller.reject);

module.exports = router;
