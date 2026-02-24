const express = require("express");
const {
  registerForEvent,
  getMyRegistrations,
  scanAttendance,
  overrideAttendance,
} = require("../controllers/registrationController");

const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// attendance scanning (organizer or participant self check-in)
router.post("/scan", protect, authorize("organizer", "participant"), scanAttendance);

router.get("/my", protect, authorize("participant"), getMyRegistrations);

// participant registers for event
router.post("/:eventId", protect, authorize("participant"), registerForEvent);

router.patch("/:id/attendance", protect, authorize("organizer"), overrideAttendance);


module.exports = router;
