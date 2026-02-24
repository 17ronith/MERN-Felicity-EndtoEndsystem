const express = require("express");
const {
  getMe,
  updatePreferences,
  updateProfile,
  updateOrganizerProfile,
  listOrganizers,
} = require("../controllers/userController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/me", protect, getMe);
router.put("/me/preferences", protect, authorize("participant"), updatePreferences);
router.put("/me/profile", protect, authorize("participant"), updateProfile);
router.put("/me/organizer-profile", protect, authorize("organizer"), updateOrganizerProfile);
router.get("/organizers", listOrganizers);

module.exports = router;
