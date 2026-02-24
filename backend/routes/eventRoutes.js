const express = require("express");
const {
  createEvent,
  publishEvent,
  getEvents,
  getOrganizerEvents,
} = require("../controllers/eventController");

const {
  getEventById,
  updateEvent,
  updateEventStatus,
  getMerchandiseOrders,
  updateMerchandiseStock,
  getEventAnalytics,
  submitEventFeedback,
  getEventFeedback,
  getEventParticipants,
  exportEventParticipantsCsv,
  exportEventAttendanceCsv,
} = require("../controllers/eventController");

const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, authorize("organizer"), createEvent);
router.get("/organizer/mine", protect, authorize("organizer"), getOrganizerEvents);


router.patch("/:id/publish", protect, authorize("organizer"), publishEvent);
router.patch("/:id", protect, authorize("organizer"), updateEvent);
router.patch("/:id/status", protect, authorize("organizer"), updateEventStatus);
router.get("/:id/orders", protect, authorize("organizer"), getMerchandiseOrders);
router.get("/:id/analytics", protect, authorize("organizer"), getEventAnalytics);
router.post("/:id/feedback", protect, authorize("participant"), submitEventFeedback);
router.get("/:id/feedback", protect, authorize("organizer"), getEventFeedback);
router.get("/:id/participants", protect, authorize("organizer"), getEventParticipants);
router.get(
  "/:id/participants/export",
  protect,
  authorize("organizer"),
  exportEventParticipantsCsv
);
router.get(
  "/:id/attendance/export",
  protect,
  authorize("organizer"),
  exportEventAttendanceCsv
);
router.patch(
  "/:id/merchandise/stock",
  protect,
  authorize("organizer"),
  updateMerchandiseStock
);

router.get("/", getEvents);
router.get("/:id", getEventById);



module.exports = router;
