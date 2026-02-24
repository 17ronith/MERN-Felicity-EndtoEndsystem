const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const nodemailer = require("nodemailer");
const qrcode = require("qrcode");

const Event = require("../models/event");
const Registration = require("../models/registration");
const Team = require("../models/team");
const TeamInvite = require("../models/teamInvite");
const TeamMessage = require("../models/teamMessage");
const User = require("../models/User");

const generateInviteCode = () => crypto.randomBytes(4).toString("hex").toUpperCase();

const generateTicketId = () => {
  return "TIX-" + crypto.randomBytes(4).toString("hex").toUpperCase();
};

const buildQrPayload = (ticketId, eventId, participantId) => {
  return `TICKET:${ticketId}|EVENT:${eventId}|USER:${participantId}`;
};

const getTicketPaths = (ticketId) => {
  const fileName = `${ticketId}.png`;
  const absolutePath = path.join(__dirname, "..", "uploads", "tickets", fileName);
  const relativePath = path.join("uploads", "tickets", fileName);
  return { absolutePath, relativePath };
};

const createTicketAssets = async (qrCodeData, ticketId) => {
  const { absolutePath, relativePath } = getTicketPaths(ticketId);
  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  const qrCodeImage = await qrcode.toDataURL(qrCodeData, {
    errorCorrectionLevel: "M",
    width: 256,
  });
  const qrBuffer = await qrcode.toBuffer(qrCodeData, {
    errorCorrectionLevel: "M",
    width: 256,
  });

  await fs.writeFile(absolutePath, qrBuffer);

  return { qrCodeImage, ticketFile: relativePath, ticketFilePath: absolutePath };
};

const sendTicketEmail = async ({ to, eventTitle, ticketId, ticketFilePath }) => {
  if (!to) {
    return { skipped: true };
  }
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;

  if (!host || !port || !user || !pass) {
    return { skipped: true };
  }

  const transporter = nodemailer.createTransport({
    host,
    port: Number(port),
    secure: Number(port) === 465,
    auth: { user, pass },
    family: 4,
  });

  await transporter.sendMail({
    from,
    to,
    subject: `Your ticket for ${eventTitle}`,
    text: `Here is your ticket for ${eventTitle}. Ticket ID: ${ticketId}.`,
    attachments: [
      {
        filename: `${ticketId}.png`,
        path: ticketFilePath,
      },
    ],
  });

  return { skipped: false };
};

const sendInviteEmail = async ({ to, eventTitle, teamName, inviteCode, inviteLink }) => {
  if (!to) {
    return { skipped: true };
  }
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;

  if (!host || !port || !user || !pass) {
    return { skipped: true };
  }

  const transporter = nodemailer.createTransport({
    host,
    port: Number(port),
    secure: Number(port) === 465,
    auth: { user, pass },
    family: 4,
  });

  const linkLine = inviteLink ? `Invite link: ${inviteLink}` : "";

  await transporter.sendMail({
    from,
    to,
    subject: `Team invite for ${eventTitle}`,
    text: `You have been invited to join the team "${teamName}" for ${eventTitle}.\nInvite code: ${inviteCode}.\n${linkLine}`,
  });

  return { skipped: false };
};

const getAcceptedMembers = (team) =>
  (team.members || []).filter((member) => member.status === "accepted");

const getRequiredFieldLabels = (fields) =>
  fields
    .filter((field) => field.required)
    .map((field) => field.label);

const ensureTeamCompletion = async (team, event) => {
  const acceptedCount = getAcceptedMembers(team).length;
  if (acceptedCount < team.size) {
    return { completed: false };
  }

  if (team.status === "complete") {
    return { completed: true };
  }

  team.status = "complete";
  await team.save();

  const acceptedMembers = getAcceptedMembers(team);
  const participants = await User.find({
    _id: { $in: acceptedMembers.map((member) => member.user) },
  }).select("email");

  const registrations = [];

  for (const member of acceptedMembers) {
    const existing = await Registration.findOne({
      event: event._id,
      participant: member.user,
    });
    if (existing) {
      registrations.push(existing);
      continue;
    }

    const ticketId = generateTicketId();
    const qrCodeData = buildQrPayload(ticketId, event._id, member.user);
    const ticketAssets = await createTicketAssets(qrCodeData, ticketId);

    const registration = await Registration.create({
      participant: member.user,
      event: event._id,
      team: team._id,
      ticketId,
      qrCodeData,
      qrCodeImage: ticketAssets.qrCodeImage,
      ticketFile: ticketAssets.ticketFile,
      formData: team.formData || {},
    });

    const participant = participants.find((entry) => String(entry._id) === String(member.user));
    await sendTicketEmail({
      to: participant?.email,
      eventTitle: event.title,
      ticketId,
      ticketFilePath: ticketAssets.ticketFilePath,
    });

    registrations.push(registration);
  }

  return { completed: true, registrations };
};

// @desc    Create a team for an event
// @route   POST /api/teams
// @access  Participant only
exports.createTeam = async (req, res) => {
  try {
    const { eventId, name, size, formData } = req.body;

    if (!eventId || !name || !size) {
      return res.status(400).json({ message: "eventId, name, and size are required" });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (!event.teamSettings?.enabled) {
      return res.status(400).json({ message: "Team registration is not enabled" });
    }

    const minSize = Number(event.teamSettings.minSize || 1);
    const maxSize = Number(event.teamSettings.maxSize || minSize);
    const teamSize = Number(size);

    if (teamSize < minSize || teamSize > maxSize) {
      return res.status(400).json({ message: "Team size out of allowed range" });
    }

    const existingTeam = await Team.findOne({
      event: eventId,
      "members.user": req.user.id,
    });
    if (existingTeam) {
      return res.status(400).json({ message: "You are already in a team" });
    }

    const existingRegistration = await Registration.findOne({
      event: eventId,
      participant: req.user.id,
    });
    if (existingRegistration) {
      return res.status(400).json({ message: "You are already registered" });
    }

    if (event.registrationForm && event.registrationForm.length > 0) {
      const requiredLabels = getRequiredFieldLabels(event.registrationForm);
      const missing = requiredLabels.filter(
        (label) => !formData || formData[label] === undefined || formData[label] === ""
      );
      if (missing.length > 0) {
        return res.status(400).json({
          message: "Missing required form fields",
          missing,
        });
      }
    }

    const inviteCode = generateInviteCode();
    const mergedForm = {
      ...(formData || {}),
      "Team Name": name,
    };

    const team = await Team.create({
      event: eventId,
      name,
      leader: req.user.id,
      size: teamSize,
      inviteCode,
      members: [
        {
          user: req.user.id,
          status: "accepted",
          joinedAt: new Date(),
        },
      ],
      formData: mergedForm,
    });

    res.status(201).json({
      message: "Team created",
      team,
      inviteCode: team.inviteCode,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Invite members to team
// @route   POST /api/teams/:id/invites
// @access  Participant only
exports.createTeamInvites = async (req, res) => {
  try {
    const { emails } = req.body;
    const team = await Team.findById(req.params.id).populate("event", "title");

    if (!team) {
      return res.status(404).json({ message: "Team not found" });
    }

    if (String(team.leader) !== String(req.user.id)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (team.status === "complete") {
      return res.status(400).json({ message: "Team is already complete" });
    }

    const emailList = Array.isArray(emails) ? emails : [];
    const created = [];
    const appUrl = process.env.FRONTEND_URL || process.env.CLIENT_URL || "";
    const inviteLink = appUrl
      ? `${String(appUrl).replace(/\/$/, "")}/?teamInvite=${team.inviteCode}`
      : "";
    for (const email of emailList) {
      if (!email) {
        continue;
      }
      const invite = await TeamInvite.create({
        team: team._id,
        event: team.event,
        code: team.inviteCode,
        email,
        createdBy: req.user.id,
      });
      created.push(invite);
      try {
        await sendInviteEmail({
          to: email,
          eventTitle: team.event?.title || "the event",
          teamName: team.name,
          inviteCode: team.inviteCode,
          inviteLink,
        });
      } catch (mailError) {
        console.error("Invite email failed", mailError);
      }
    }

    res.json({
      message: "Invites created",
      inviteCode: team.inviteCode,
      invites: created,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get pending invites for current participant
// @route   GET /api/teams/invites
// @access  Participant only
exports.getMyInvites = async (req, res) => {
  try {
    const email = String(req.user.email || "").toLowerCase();
    if (!email) {
      return res.json({ invites: [] });
    }

    const invites = await TeamInvite.find({ email, status: "pending" })
      .sort({ createdAt: -1 })
      .populate({
        path: "team",
        select: "name inviteCode size status leader event",
        populate: { path: "event", select: "title startDate endDate" },
      })
      .populate("createdBy", "firstName lastName email");

    res.json({ invites });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Join a team by invite code
// @route   POST /api/teams/join
// @access  Participant only
exports.joinTeamByCode = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ message: "Invite code is required" });
    }

    const team = await Team.findOne({ inviteCode: code });
    if (!team) {
      return res.status(404).json({ message: "Invite not found" });
    }

    if (team.status === "complete") {
      return res.status(400).json({ message: "Team is already complete" });
    }

    const event = await Event.findById(team.event);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (!event.teamSettings?.enabled) {
      return res.status(400).json({ message: "Team registration is not enabled" });
    }

    const existingMember = team.members.find(
      (member) => String(member.user) === String(req.user.id)
    );
    if (existingMember) {
      return res.status(400).json({ message: "You are already in this team" });
    }

    const acceptedCount = getAcceptedMembers(team).length;
    if (acceptedCount >= team.size) {
      return res.status(400).json({ message: "Team is already full" });
    }

    team.members.push({
      user: req.user.id,
      status: "accepted",
      joinedAt: new Date(),
    });
    await team.save();

    const userEmail = req.user.email || "";
    const pendingInvite = await TeamInvite.findOne({
      team: team._id,
      status: "pending",
      $or: [{ email: userEmail }, { email: { $exists: false } }, { email: null }],
    });

    if (pendingInvite) {
      pendingInvite.status = "accepted";
      pendingInvite.acceptedBy = req.user.id;
      pendingInvite.acceptedAt = new Date();
      await pendingInvite.save();
    } else {
      await TeamInvite.create({
        team: team._id,
        event: team.event,
        code: team.inviteCode,
        email: userEmail || undefined,
        status: "accepted",
        createdBy: team.leader,
        acceptedBy: req.user.id,
        acceptedAt: new Date(),
      });
    }

    const completion = await ensureTeamCompletion(team, event);

    res.json({
      message: completion.completed ? "Team completed" : "Joined team",
      team,
      completed: completion.completed,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get teams for current participant
// @route   GET /api/teams/my
// @access  Participant only
exports.getMyTeams = async (req, res) => {
  try {
    const teams = await Team.find({ "members.user": req.user.id })
      .populate("event", "title startDate endDate status teamSettings")
      .populate("leader", "firstName lastName email")
      .populate("members.user", "firstName lastName email");
    res.json({ teams });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get team details
// @route   GET /api/teams/:id
// @access  Participant only
exports.getTeamById = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate("event", "title startDate endDate status teamSettings")
      .populate("leader", "firstName lastName email")
      .populate("members.user", "firstName lastName email");

    if (!team) {
      return res.status(404).json({ message: "Team not found" });
    }

    const isMember = team.members.some(
      (member) => String(member.user?._id || member.user) === String(req.user.id)
    );
    if (!isMember) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const invites = await TeamInvite.find({ team: team._id }).sort({ createdAt: -1 });

    res.json({ team, invites });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Send team message (REST fallback)
// @route   POST /api/teams/:id/messages
// @access  Participant only
exports.sendTeamMessage = async (req, res) => {
  try {
    const { content, attachment } = req.body;
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ message: "Team not found" });
    }

    if (team.status !== "complete") {
      return res.status(400).json({ message: "Team chat is available after team completion" });
    }

    const isMember = team.members.some(
      (member) => String(member.user) === String(req.user.id)
    );
    if (!isMember) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (!content && !attachment?.url) {
      return res.status(400).json({ message: "Message content or attachment is required" });
    }

    const message = await TeamMessage.create({
      team: team._id,
      sender: req.user.id,
      content: content || "",
      attachment: attachment || undefined,
    });

    res.status(201).json({ message });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get team message history
// @route   GET /api/teams/:id/messages
// @access  Participant only
exports.getTeamMessages = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ message: "Team not found" });
    }

    const isMember = team.members.some(
      (member) => String(member.user) === String(req.user.id)
    );
    if (!isMember) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const messages = await TeamMessage.find({ team: team._id })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("sender", "firstName lastName email");

    res.json({ messages: messages.reverse() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
