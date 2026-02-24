const express = require("express");
const { createResetRequest } = require("../controllers/passwordResetController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, authorize("organizer"), createResetRequest);

module.exports = router;
