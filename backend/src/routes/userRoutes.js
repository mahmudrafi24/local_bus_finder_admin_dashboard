const express = require("express");
const router = express.Router();
const controller = require("../controllers/userController");

router.get("/",              controller.getUsers);
router.get("/count",         controller.getUserCount);
router.get("/:uid",          controller.getUser);
router.put("/:uid/admin",    controller.toggleAdmin);
router.put("/:uid/disable",  controller.toggleDisable);

module.exports = router;
