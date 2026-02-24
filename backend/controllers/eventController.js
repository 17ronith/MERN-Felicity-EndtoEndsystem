const https = require("https");
const Event = require("../models/event");
const EventFeedback = require("../models/eventFeedback");
const Registration = require("../models/registration");
const User = require("../models/User");

const hasForm = (event) => Array.isArray(event.registrationForm) && event.registrationForm.length > 0;
const hasMerchandise = (event) =>
  Array.isArray(event.merchandiseItems) && event.merchandiseItems.length > 0;

const buildCsv = (rows, headers) => {
  const escapeValue = (value) => {
    if (value === null || value === undefined) {
      return "";
    }
    const stringValue = String(value);
    if (stringValue.includes(",") || stringValue.includes("\n") || stringValue.includes("\"")) {
      return `"${stringValue.replace(/\"/g, '""')}"`;
    }
    return stringValue;
  };

  const headerLine = headers.map((header) => escapeValue(header.label)).join(",");
  const lines = rows.map((row) =>
    headers.map((header) => escapeValue(row[header.key])).join(",")
  );

  return [headerLine, ...lines].join("\n");
};

const getParticipantName = (participant) => {
  if (!participant) {
    return "";
  }
  const firstName = participant.firstName || "";
  const lastName = participant.lastName || "";
  return `${firstName} ${lastName}`.trim();
};

const sendDiscordWebhook = (webhookUrl, payload) =>
  new Promise((resolve) => {
    if (!webhookUrl) {
      resolve(false);
      return;
    }
    try {
      const url = new URL(webhookUrl);
      const body = JSON.stringify(payload);
      const request = https.request(
        {
          hostname: url.hostname,
          path: `${url.pathname}${url.search}`,
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(body),
          },
        },
        (res) => {
          res.on("data", () => {});
          res.on("end", () => resolve(res.statusCode >= 200 && res.statusCode < 300));
        }
      );
      request.on("error", () => resolve(false));
      request.write(body);
      request.end();
    } catch (error) {
      resolve(false);
    }
  });

// @desc    Create a new event
// @route   POST /api/events
// @access  Organizer only
exports.createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      location,
      type,
      eligibility,
      registrationDeadline,
      registrationLimit,
      registrationFee,
      tags,
      registrationForm,
      merchandiseItems,
      purchaseLimitPerParticipant,
      startDate,
      endDate,
      teamSettings,
    } = req.body;


    // Basic validation
    if (
      !title ||
      !description ||
      !location ||
      !type ||
      !registrationDeadline ||
      !startDate ||
      !endDate
    ) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const normalizedTeamSettings = teamSettings && teamSettings.enabled
      ? {
          enabled: true,
          minSize: Number(teamSettings.minSize || 1),
          maxSize: Number(teamSettings.maxSize || teamSettings.minSize || 1),
        }
      : { enabled: false };

    if (normalizedTeamSettings.enabled) {
      if (type !== "normal") {
        return res.status(400).json({ message: "Team registration is only for normal events" });
      }
      if (
        normalizedTeamSettings.minSize < 1 ||
        normalizedTeamSettings.maxSize < normalizedTeamSettings.minSize
      ) {
        return res.status(400).json({ message: "Invalid team size range" });
      }
    }

    // Create event
    const event = await Event.create({
      title,
      description,
      location,
      type,
      eligibility,
      registrationDeadline,
      registrationLimit,
      registrationFee,
      tags,
      registrationForm,
      merchandiseItems,
      purchaseLimitPerParticipant,
      startDate,
      endDate,
      teamSettings: normalizedTeamSettings,
      organizer: req.user.id,
    });


    res.status(201).json({
      message: "Event created successfully",
      event,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Publish an event
// @route   PATCH /api/events/:id/publish
// @access  Organizer only
exports.publishEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    // ensure organizer owns this event
    if (event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (event.type === "normal" && !hasForm(event)) {
      return res.status(400).json({
        message: "Normal events require a registration form before publish",
      });
    }

    if (event.type === "merchandise" && !hasMerchandise(event)) {
      return res.status(400).json({
        message: "Merchandise events require item details before publish",
      });
    }

    event.status = "published";
    await event.save();

    const organizer = await User.findById(event.organizer).select(
      "organizerName discordWebhookUrl"
    );
    if (organizer?.discordWebhookUrl) {
      await sendDiscordWebhook(organizer.discordWebhookUrl, {
        username: "Felicity Bot",
        content: `New event published: ${event.title}`,
        embeds: [
          {
            title: event.title,
            description: event.description,
            fields: [
              { name: "Start", value: new Date(event.startDate).toLocaleString() },
              { name: "End", value: new Date(event.endDate).toLocaleString() },
            ],
          },
        ],
      });
    }

    res.json({
      message: "Event published",
      event,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get all visible events
// @route   GET /api/events
// @access  Public
exports.getEvents = async (req, res) => {
  try {
    const events = await Event.find({
      status: { $ne: "draft" },
    }).populate("organizer", "organizerName email contactEmail category description");

    res.json(events);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get organizer events (including drafts)
// @route   GET /api/events/organizer/mine
// @access  Organizer only
exports.getOrganizerEvents = async (req, res) => {
  try {
    const events = await Event.find({ organizer: req.user.id }).sort({ createdAt: -1 });
    res.json({ events });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get single event details
// @route   GET /api/events/:id
// @access  Public
exports.getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("organizer", "organizerName email contactEmail category description");

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    // hide draft events from public
    if (event.status === "draft") {
      return res.status(403).json({ message: "Event not available" });
    }

    res.json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Update event details with edit rules
// @route   PATCH /api/events/:id
// @access  Organizer only
exports.updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const updates = req.body;

    if (event.status === "draft") {
      if (updates.teamSettings && updates.teamSettings.enabled) {
        if (event.type !== "normal") {
          return res.status(400).json({ message: "Team registration is only for normal events" });
        }
        const minSize = Number(updates.teamSettings.minSize || 1);
        const maxSize = Number(updates.teamSettings.maxSize || minSize);
        if (minSize < 1 || maxSize < minSize) {
          return res.status(400).json({ message: "Invalid team size range" });
        }
        updates.teamSettings = {
          enabled: true,
          minSize,
          maxSize,
        };
      }
      if (updates.registrationForm) {
        const registrationCount = await Registration.countDocuments({
          event: event._id,
        });
        if (registrationCount > 0) {
          return res.status(400).json({
            message: "Registration form is locked after first registration",
          });
        }
      }

      Object.assign(event, updates);
    } else if (event.status === "published") {
      const allowedKeys = ["description", "registrationDeadline", "registrationLimit", "status"];
      const incomingKeys = Object.keys(updates);
      const invalidKeys = incomingKeys.filter((key) => !allowedKeys.includes(key));

      if (invalidKeys.length > 0) {
        return res.status(400).json({
          message: "Only description, deadline, limit, or status can be updated",
        });
      }

      if (
        updates.registrationLimit !== undefined &&
        updates.registrationLimit < event.registrationLimit
      ) {
        return res.status(400).json({
          message: "Registration limit can only be increased",
        });
      }

      if (updates.status && updates.status !== "closed") {
        return res.status(400).json({
          message: "Published events can only be closed",
        });
      }

      Object.assign(event, updates);
    } else {
      return res.status(400).json({
        message: "Ongoing or completed events cannot be edited",
      });
    }

    await event.save();

    res.json({
      message: "Event updated successfully",
      event,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Update event status
// @route   PATCH /api/events/:id/status
// @access  Organizer only
exports.updateEventStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const allowedNext = {
      draft: ["published"],
      published: ["ongoing", "closed"],
      ongoing: ["completed", "closed"],
      completed: [],
      closed: [],
    };

    if (!allowedNext[event.status].includes(status)) {
      return res.status(400).json({ message: "Invalid status transition" });
    }

    if (status === "published") {
      if (event.type === "normal" && !hasForm(event)) {
        return res.status(400).json({
          message: "Normal events require a registration form before publish",
        });
      }

      if (event.type === "merchandise" && !hasMerchandise(event)) {
        return res.status(400).json({
          message: "Merchandise events require item details before publish",
        });
      }
    }

    event.status = status;
    await event.save();

    res.json({
      message: "Status updated successfully",
      event,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get merchandise orders for an event
// @route   GET /api/events/:id/orders
// @access  Organizer only
exports.getMerchandiseOrders = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (event.type !== "merchandise") {
      return res.status(400).json({ message: "Not a merchandise event" });
    }

    const orders = await Registration.find({
      event: event._id,
      merchandiseSelection: { $exists: true, $ne: null },
    })
      .populate("participant", "email firstName lastName")
      .sort({ createdAt: -1 });

    res.json({
      eventId: event._id,
      orders,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Update merchandise stock for an event
// @route   PATCH /api/events/:id/merchandise/stock
// @access  Organizer only
exports.updateMerchandiseStock = async (req, res) => {
  try {
    const { itemName, size, color, quantityChange, newStock } = req.body;
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (event.type !== "merchandise") {
      return res.status(400).json({ message: "Not a merchandise event" });
    }

    if (!itemName) {
      return res.status(400).json({ message: "itemName is required" });
    }

    const item = event.merchandiseItems.find((entry) => entry.name === itemName);

    if (!item) {
      return res.status(404).json({ message: "Merchandise item not found" });
    }

    if (Array.isArray(item.variants) && item.variants.length > 0) {
      const hasSize = item.variants.some((entry) => entry.size);
      const hasColor = item.variants.some((entry) => entry.color);

      if (hasSize && !size) {
        return res.status(400).json({ message: "size is required for variant updates" });
      }
      if (hasColor && !color) {
        return res.status(400).json({ message: "color is required for variant updates" });
      }

      let variant = item.variants.find(
        (entry) =>
          (!hasSize || entry.size === size) && (!hasColor || entry.color === color)
      );

      if (!variant && !hasSize && !hasColor) {
        variant = item.variants[0];
      }

      if (!variant) {
        return res.status(404).json({ message: "Variant not found" });
      }

      if (newStock !== undefined) {
        variant.stock = Number(newStock);
      } else if (quantityChange !== undefined) {
        variant.stock = Number(variant.stock || 0) + Number(quantityChange);
      } else {
        return res.status(400).json({
          message: "quantityChange or newStock is required",
        });
      }
    } else {
      if (newStock !== undefined) {
        item.stock = Number(newStock);
      } else if (quantityChange !== undefined) {
        item.stock = Number(item.stock || 0) + Number(quantityChange);
      } else {
        return res.status(400).json({
          message: "quantityChange or newStock is required",
        });
      }
    }

    await event.save();

    res.json({
      message: "Stock updated successfully",
      merchandiseItems: event.merchandiseItems,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Event analytics for organizer
// @route   GET /api/events/:id/analytics
// @access  Organizer only
exports.getEventAnalytics = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const registrations = await Registration.find({ event: event._id });
    const totalRegistrations = registrations.length;
    const attendedCount = registrations.filter(
      (registration) => registration.status === "attended"
    ).length;

    let revenue = 0;
    if (event.type === "normal") {
      revenue = totalRegistrations * Number(event.registrationFee || 0);
    } else if (event.type === "merchandise") {
      revenue = registrations.reduce((sum, registration) => {
        const item = registration.merchandiseSelection;
        if (!item) {
          return sum;
        }
        return sum + Number(item.price || 0) * Number(item.quantity || 0);
      }, 0);
    }

    const feedbackStats = await EventFeedback.aggregate([
      { $match: { event: event._id } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$rating" },
          totalFeedback: { $sum: 1 },
        },
      },
    ]);
    const feedbackSummary = feedbackStats[0] || { averageRating: 0, totalFeedback: 0 };

    res.json({
      eventId: event._id,
      status: event.status,
      totalRegistrations,
      attendedCount,
      revenue,
      averageRating: feedbackSummary.averageRating || 0,
      totalFeedback: feedbackSummary.totalFeedback || 0,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Submit anonymous feedback (attended participants only)
// @route   POST /api/events/:id/feedback
// @access  Participant only
exports.submitEventFeedback = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const numericRating = Number(rating);

    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const registration = await Registration.findOne({
      event: event._id,
      participant: req.user.id,
      status: "attended",
    });
    if (!registration) {
      return res.status(403).json({ message: "Feedback is allowed only after attendance" });
    }

    const existing = await EventFeedback.findOne({
      event: event._id,
      participant: req.user.id,
    });
    if (existing) {
      return res.status(400).json({ message: "Feedback already submitted" });
    }

    const feedback = await EventFeedback.create({
      event: event._id,
      participant: req.user.id,
      rating: numericRating,
      comment: comment || "",
    });

    res.status(201).json({
      message: "Feedback submitted",
      feedback: {
        _id: feedback._id,
        rating: feedback.rating,
        comment: feedback.comment,
        createdAt: feedback.createdAt,
      },
    });
  } catch (error) {
    console.error(error);
    if (error?.code === 11000) {
      return res.status(400).json({ message: "Feedback already submitted" });
    }
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    View feedback summary and list
// @route   GET /api/events/:id/feedback
// @access  Organizer only
exports.getEventFeedback = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const ratingFilter = req.query.rating ? Number(req.query.rating) : null;
    const listQuery = { event: event._id };
    if (ratingFilter && ratingFilter >= 1 && ratingFilter <= 5) {
      listQuery.rating = ratingFilter;
    }

    const [summaryStats, ratingCounts, feedback] = await Promise.all([
      EventFeedback.aggregate([
        { $match: { event: event._id } },
        {
          $group: {
            _id: null,
            averageRating: { $avg: "$rating" },
            totalFeedback: { $sum: 1 },
          },
        },
      ]),
      EventFeedback.aggregate([
        { $match: { event: event._id } },
        { $group: { _id: "$rating", count: { $sum: 1 } } },
      ]),
      EventFeedback.find(listQuery)
        .select("rating comment createdAt")
        .sort({ createdAt: -1 })
        .limit(200),
    ]);

    const summary = summaryStats[0] || { averageRating: 0, totalFeedback: 0 };
    const counts = ratingCounts.reduce((acc, entry) => {
      acc[entry._id] = entry.count;
      return acc;
    }, {});

    res.json({
      eventId: event._id,
      summary: {
        averageRating: summary.averageRating || 0,
        totalFeedback: summary.totalFeedback || 0,
        counts,
      },
      feedback,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get participant list for an event
// @route   GET /api/events/:id/participants
// @access  Organizer only
exports.getEventParticipants = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const { status, search } = req.query;
    const query = { event: event._id };

    if (status) {
      query.status = status;
    }

    let registrations = await Registration.find(query)
      .populate("participant", "email firstName lastName contactNumber")
      .sort({ createdAt: -1 });

    if (search) {
      const term = String(search).toLowerCase();
      registrations = registrations.filter((registration) => {
        const participant = registration.participant;
        const name = getParticipantName(participant).toLowerCase();
        const email = participant?.email?.toLowerCase() || "";
        return name.includes(term) || email.includes(term);
      });
    }

    res.json({
      eventId: event._id,
      participants: registrations,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Export participant list to CSV
// @route   GET /api/events/:id/participants/export
// @access  Organizer only
exports.exportEventParticipantsCsv = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const registrations = await Registration.find({ event: event._id })
      .populate("participant", "email firstName lastName contactNumber")
      .sort({ createdAt: -1 });

    const rows = registrations.map((registration) => {
      const participant = registration.participant;
      const merch = registration.merchandiseSelection;
      return {
        name: getParticipantName(participant),
        email: participant?.email || "",
        contactNumber: participant?.contactNumber || "",
        ticketId: registration.ticketId || "",
        status: registration.status || "",
        registeredAt: registration.createdAt ? registration.createdAt.toISOString() : "",
        checkedInAt: registration.checkedInAt
          ? new Date(registration.checkedInAt).toISOString()
          : "",
        checkedInMethod: registration.checkedInMethod || "",
        itemName: merch?.itemName || "",
        quantity: merch?.quantity || "",
        price: merch?.price || "",
      };
    });

    const headers = [
      { key: "name", label: "Name" },
      { key: "email", label: "Email" },
      { key: "contactNumber", label: "Contact Number" },
      { key: "ticketId", label: "Ticket ID" },
      { key: "status", label: "Status" },
      { key: "registeredAt", label: "Registered At" },
      { key: "checkedInAt", label: "Checked In At" },
      { key: "checkedInMethod", label: "Checked In Method" },
      { key: "itemName", label: "Item Name" },
      { key: "quantity", label: "Quantity" },
      { key: "price", label: "Price" },
    ];

    const csv = buildCsv(rows, headers);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=event-${event._id}-participants.csv`
    );
    res.send(csv);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Export attendance report to CSV
// @route   GET /api/events/:id/attendance/export
// @access  Organizer only
exports.exportEventAttendanceCsv = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const registrations = await Registration.find({ event: event._id })
      .populate("participant", "email firstName lastName contactNumber")
      .populate("checkedInBy", "email")
      .sort({ createdAt: -1 });

    const rows = registrations.map((registration) => {
      const participant = registration.participant;
      return {
        name: getParticipantName(participant),
        email: participant?.email || "",
        contactNumber: participant?.contactNumber || "",
        ticketId: registration.ticketId || "",
        status: registration.status || "",
        checkedInAt: registration.checkedInAt
          ? new Date(registration.checkedInAt).toISOString()
          : "",
        checkedInMethod: registration.checkedInMethod || "",
        checkedInBy: registration.checkedInBy?.email || "",
      };
    });

    const headers = [
      { key: "name", label: "Name" },
      { key: "email", label: "Email" },
      { key: "contactNumber", label: "Contact Number" },
      { key: "ticketId", label: "Ticket ID" },
      { key: "status", label: "Status" },
      { key: "checkedInAt", label: "Checked In At" },
      { key: "checkedInMethod", label: "Checked In Method" },
      { key: "checkedInBy", label: "Checked In By" },
    ];

    const csv = buildCsv(rows, headers);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=event-${event._id}-attendance.csv`
    );
    res.send(csv);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};



