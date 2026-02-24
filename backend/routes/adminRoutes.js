const express = require("express");
const {
  createOrganizer,
  listOrganizers,
  updateOrganizerStatus,
  deleteOrganizer,
  resetOrganizerPassword,
} = require("../controllers/adminController");
const {
  listResetRequests,
  updateResetRequest,
} = require("../controllers/passwordResetController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, authorize("admin"));

router.post("/organizers", createOrganizer);
router.get("/organizers", listOrganizers);
router.patch("/organizers/:id/status", updateOrganizerStatus);
router.delete("/organizers/:id", deleteOrganizer);
router.post("/organizers/:id/reset-password", resetOrganizerPassword);
router.get("/password-resets", listResetRequests);
router.patch("/password-resets/:id", updateResetRequest);

module.exports = router;
