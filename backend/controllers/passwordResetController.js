const bcrypt = require("bcrypt");
const crypto = require("crypto");
const PasswordResetRequest = require("../models/passwordResetRequest");
const User = require("../models/User");

const generatePassword = () =>
  crypto
    .randomBytes(6)
    .toString("base64")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 10);

// @desc    Organizer requests a password reset
// @route   POST /api/password-resets
// @access  Organizer only
exports.createResetRequest = async (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ message: "Reason is required" });
    }

    const existing = await PasswordResetRequest.findOne({
      organizer: req.user.id,
      status: "pending",
    });

    if (existing) {
      return res.status(400).json({ message: "A pending request already exists" });
    }

    const request = await PasswordResetRequest.create({
      organizer: req.user.id,
      reason,
    });

    res.status(201).json({
      message: "Password reset request submitted",
      request,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    List password reset requests
// @route   GET /api/admin/password-resets
// @access  Admin only
exports.listResetRequests = async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};

    if (status) {
      query.status = status;
    }

    const requests = await PasswordResetRequest.find(query)
      .populate("organizer", "email organizerName")
      .populate("processedBy", "email")
      .sort({ createdAt: -1 });

    res.json({ requests });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Approve/reject reset request
// @route   PATCH /api/admin/password-resets/:id
// @access  Admin only
exports.updateResetRequest = async (req, res) => {
  try {
    const { status, adminComment } = req.body;

    if (!status || !["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Valid status is required" });
    }

    const request = await PasswordResetRequest.findById(req.params.id).populate(
      "organizer"
    );

    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    if (request.status !== "pending") {
      return res.status(400).json({ message: "Request already processed" });
    }

    let credentials = null;

    if (status === "approved") {
      const organizer = await User.findById(request.organizer._id);
      if (!organizer) {
        return res.status(404).json({ message: "Organizer not found" });
      }

      const plainPassword = generatePassword();
      organizer.password = await bcrypt.hash(plainPassword, 10);
      await organizer.save();

      credentials = {
        password: plainPassword,
      };
    }

    request.status = status;
    request.adminComment = adminComment || "";
    request.processedBy = req.user.id;
    request.resolvedAt = new Date();
    await request.save();

    res.json({
      message: "Request updated",
      request,
      credentials,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
