const express = require("express");
const {
  createTeam,
  createTeamInvites,
  getMyInvites,
  joinTeamByCode,
  getMyTeams,
  getTeamById,
  sendTeamMessage,
  getTeamMessages,
} = require("../controllers/teamController");

const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, authorize("participant"), createTeam);
router.post("/join", protect, authorize("participant"), joinTeamByCode);
router.get("/my", protect, authorize("participant"), getMyTeams);
router.get("/invites", protect, authorize("participant"), getMyInvites);
router.get("/:id", protect, authorize("participant"), getTeamById);
router.post("/:id/invites", protect, authorize("participant"), createTeamInvites);
router.get("/:id/messages", protect, authorize("participant"), getTeamMessages);
router.post("/:id/messages", protect, authorize("participant"), sendTeamMessage);

module.exports = router;
