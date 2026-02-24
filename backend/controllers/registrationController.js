const Registration = require("../models/registration");
const Event = require("../models/event");
const User = require("../models/User");
const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const nodemailer = require("nodemailer");
const qrcode = require("qrcode");

// generate unique ticket id
const generateTicketId = () => {
  return "TIX-" + crypto.randomBytes(4).toString("hex").toUpperCase();
};

const buildQrPayload = (ticketId, eventId, participantId) => {
  return `TICKET:${ticketId}|EVENT:${eventId}|USER:${participantId}`;
};

const parseQrPayload = (payload) => {
  if (!payload || typeof payload !== "string") {
    return null;
  }
  const parts = payload.split("|");
  const data = {};
  parts.forEach((part) => {
    const [key, value] = part.split(":");
    if (key && value) {
      data[key.trim().toLowerCase()] = value.trim();
    }
  });
  if (!data.ticket || !data.event || !data.user) {
    return null;
  }
  return {
    ticketId: data.ticket,
    eventId: data.event,
    userId: data.user,
  };
};

const getRequiredFieldLabels = (fields) => {
  return fields
    .filter((field) => field.required)
    .map((field) => field.label);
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

// @desc    Register for an event
// @route   POST /api/registrations/:eventId
const toEndOfDay = (dateString) => {
  if (!dateString) {
    return null;
  }
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  date.setHours(23, 59, 59, 999);
  return date;
};

// @access  Participant only
exports.registerForEvent = async (req, res) => {
  try {
    const eventId = req.params.eventId;
    const { formData, merchandiseSelection } = req.body;

    // find event
    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    // must be published
    if (event.status !== "published") {
      return res.status(400).json({
        message: "Event not open for registration",
      });
    }

    // block closed/completed events
    if (event.status === "completed" || event.status === "closed") {
      return res.status(400).json({
        message: "Registrations are closed for this event",
      });
    }

    // deadline check
    const registrationDeadline = toEndOfDay(event.registrationDeadline);
    if (registrationDeadline && new Date() > registrationDeadline) {
      return res.status(400).json({
        message: "Registration deadline has passed",
      });
    }

    // block if event already started
    const startDate = toEndOfDay(event.startDate);
    if (startDate && new Date() > startDate) {
      return res.status(400).json({
        message: "Event has already started",
      });
    }

    // eligibility rules
    if (
      event.eligibility === "iiit-only" &&
      req.user.participantType !== "IIIT"
    ) {
      return res.status(403).json({
        message: "This event is only for IIIT participants",
      });
    }

    if (
      event.eligibility === "external-only" &&
      req.user.participantType === "IIIT"
    ) {
      return res.status(403).json({
        message: "This event is only for external participants",
      });
    }

    if (event.teamSettings?.enabled) {
      return res.status(400).json({
        message: "This event requires team registration",
      });
    }

    // capacity check
    if (event.registrationLimit > 0) {
      const count = await Registration.countDocuments({
        event: eventId,
      });

      if (count >= event.registrationLimit) {
        return res.status(400).json({
          message: "Registration limit reached",
        });
      }
    }

    if (event.type === "normal") {
      const existing = await Registration.findOne({
        event: eventId,
        participant: req.user.id,
      });
      if (existing) {
        return res.status(400).json({
          message: "You are already registered for this event",
        });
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

      const ticketId = generateTicketId();
      const qrCodeData = buildQrPayload(ticketId, eventId, req.user.id);
      const ticketAssets = await createTicketAssets(qrCodeData, ticketId);

      const registration = await Registration.create({
        participant: req.user.id,
        event: eventId,
        ticketId,
        qrCodeData,
        qrCodeImage: ticketAssets.qrCodeImage,
        ticketFile: ticketAssets.ticketFile,
        formData,
      });

      const participant = await User.findById(req.user.id).select("email");
      const emailStatus = await sendTicketEmail({
        to: participant?.email,
        eventTitle: event.title,
        ticketId,
        ticketFilePath: ticketAssets.ticketFilePath,
      });

      return res.status(201).json({
        message: "Successfully registered",
        ticketId: registration.ticketId,
        registration,
        emailSent: !emailStatus.skipped,
      });
    }

    if (event.type === "merchandise") {
      if (!merchandiseSelection || !merchandiseSelection.itemName) {
        return res.status(400).json({ message: "Merchandise selection required" });
      }

      const quantity = Number(merchandiseSelection.quantity || 1);
      if (quantity <= 0) {
        return res.status(400).json({ message: "Quantity must be at least 1" });
      }

      if (event.purchaseLimitPerParticipant > 0) {
        const existing = await Registration.find({
          event: eventId,
          participant: req.user.id,
        });
        const purchased = existing.reduce((sum, reg) => {
          const regQty = reg.merchandiseSelection?.quantity || 0;
          return sum + regQty;
        }, 0);

        if (purchased + quantity > event.purchaseLimitPerParticipant) {
          return res.status(400).json({
            message: "Purchase limit per participant exceeded",
          });
        }
      }

      const item = event.merchandiseItems.find(
        (entry) => entry.name === merchandiseSelection.itemName
      );

      if (!item) {
        return res.status(400).json({ message: "Invalid merchandise item" });
      }

      let price = merchandiseSelection.price;
      if (Array.isArray(item.variants) && item.variants.length > 0) {
        const hasSize = item.variants.some((entry) => entry.size);
        const hasColor = item.variants.some((entry) => entry.color);

        if (hasSize && !merchandiseSelection.size) {
          return res.status(400).json({ message: "Size is required" });
        }
        if (hasColor && !merchandiseSelection.color) {
          return res.status(400).json({ message: "Color is required" });
        }

        let variant = item.variants.find(
          (entry) =>
            (!hasSize || entry.size === merchandiseSelection.size) &&
            (!hasColor || entry.color === merchandiseSelection.color)
        );

        if (!variant && !hasSize && !hasColor) {
          variant = item.variants[0];
        }

        if (!variant) {
          return res.status(400).json({ message: "Invalid variant selection" });
        }

        if (variant.stock !== undefined && variant.stock < quantity) {
          return res.status(400).json({ message: "Not enough stock" });
        }

        variant.stock = (variant.stock || 0) - quantity;
        price = price ?? variant.price;
      } else {
        if (item.stock !== undefined && item.stock < quantity) {
          return res.status(400).json({ message: "Not enough stock" });
        }

        item.stock = (item.stock || 0) - quantity;
      }

      await event.save();

      const ticketId = generateTicketId();
      const qrCodeData = buildQrPayload(ticketId, eventId, req.user.id);
      const ticketAssets = await createTicketAssets(qrCodeData, ticketId);

      const registration = await Registration.create({
        participant: req.user.id,
        event: eventId,
        ticketId,
        qrCodeData,
        qrCodeImage: ticketAssets.qrCodeImage,
        ticketFile: ticketAssets.ticketFile,
        merchandiseSelection: {
          itemName: merchandiseSelection.itemName,
          size: merchandiseSelection.size,
          color: merchandiseSelection.color,
          price: price || 0,
          quantity,
        },
      });

      const participant = await User.findById(req.user.id).select("email");
      const emailStatus = await sendTicketEmail({
        to: participant?.email,
        eventTitle: event.title,
        ticketId,
        ticketFilePath: ticketAssets.ticketFilePath,
      });

      return res.status(201).json({
        message: "Purchase successful",
        ticketId: registration.ticketId,
        registration,
        emailSent: !emailStatus.skipped,
      });
    }

    return res.status(400).json({ message: "Unsupported event type" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get my registrations
// @route   GET /api/registrations/my
// @access  Participant only
exports.getMyRegistrations = async (req, res) => {
  try {
    const registrations = await Registration.find({
      participant: req.user.id,
    })
      .populate({
        path: "event",
        populate: {
          path: "organizer",
          select: "organizerName email contactEmail category description",
        },
      })
      .sort({ createdAt: -1 });

    res.json(registrations);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Scan QR / ticket for attendance
// @route   POST /api/registrations/scan
// @access  Organizer only
exports.scanAttendance = async (req, res) => {
  try {
    const { qrData, ticketId: rawTicketId } = req.body;
    let ticketId = rawTicketId;
    let eventId = null;
    let qrUserId = null;

    if (qrData) {
      const parsed = parseQrPayload(qrData);
      if (!parsed) {
        return res.status(400).json({ message: "Invalid QR payload" });
      }
      ticketId = parsed.ticketId;
      eventId = parsed.eventId;
      qrUserId = parsed.userId;
    }

    if (!ticketId) {
      return res.status(400).json({ message: "Ticket ID is required" });
    }

    const registration = await Registration.findOne({ ticketId }).populate("event");

    if (!registration) {
      return res.status(404).json({ message: "Registration not found" });
    }

    if (!registration.event) {
      return res.status(400).json({ message: "Event not found" });
    }

    const isOrganizer = req.user.role === "organizer";
    const isParticipant = req.user.role === "participant";

    if (isOrganizer && String(registration.event.organizer) !== String(req.user.id)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (isParticipant && !qrData) {
      return res.status(400).json({ message: "Scan the QR code to check in" });
    }

    if (isParticipant && qrUserId && String(qrUserId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (isParticipant && String(registration.participant) !== String(req.user.id)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (eventId && String(registration.event._id) !== String(eventId)) {
      return res.status(400).json({ message: "Ticket does not match this event" });
    }

    if (registration.checkedInAt || registration.status === "attended") {
      return res.status(409).json({ message: "Ticket already checked in" });
    }

    registration.checkedInAt = new Date();
    registration.checkedInBy = req.user.id;
    registration.checkedInMethod = isOrganizer ? "qr" : "self";
    registration.status = "attended";
    registration.attendanceLog = registration.attendanceLog || [];
    registration.attendanceLog.push({
      action: "check-in",
      by: req.user.id,
      at: new Date(),
      method: isOrganizer ? "qr" : "self",
    });

    await registration.save();

    res.json({
      message: "Attendance marked",
      registration,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Manual attendance override
// @route   PATCH /api/registrations/:id/attendance
// @access  Organizer only
exports.overrideAttendance = async (req, res) => {
  try {
    const { status, note } = req.body;
    if (!status || !["attended", "registered"].includes(status)) {
      return res.status(400).json({ message: "Valid status is required" });
    }

    const registration = await Registration.findById(req.params.id).populate("event");

    if (!registration) {
      return res.status(404).json({ message: "Registration not found" });
    }

    if (!registration.event) {
      return res.status(400).json({ message: "Event not found" });
    }

    if (String(registration.event.organizer) !== String(req.user.id)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    registration.attendanceLog = registration.attendanceLog || [];

    if (status === "attended") {
      registration.checkedInAt = new Date();
      registration.checkedInBy = req.user.id;
      registration.checkedInMethod = "manual";
      registration.status = "attended";
      registration.attendanceLog.push({
        action: "manual-override",
        by: req.user.id,
        at: new Date(),
        method: "manual",
        note: note || "",
      });
    } else {
      registration.checkedInAt = null;
      registration.checkedInBy = null;
      registration.checkedInMethod = null;
      registration.status = "registered";
      registration.attendanceLog.push({
        action: "manual-uncheck",
        by: req.user.id,
        at: new Date(),
        method: "manual",
        note: note || "",
      });
    }

    await registration.save();

    res.json({
      message: "Attendance updated",
      registration,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};