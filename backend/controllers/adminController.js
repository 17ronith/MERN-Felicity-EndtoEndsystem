const bcrypt = require("bcrypt");
const crypto = require("crypto");
const User = require("../models/User");

const generatePassword = () => {
  return crypto.randomBytes(6).toString("base64").replace(/[^a-zA-Z0-9]/g, "").slice(0, 10);
};

const slugify = (value) => {
  return String(value || "organizer")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.|\.$/g, "");
};

const generateOrganizerEmail = (organizerName) => {
  const slug = slugify(organizerName);
  const suffix = crypto.randomBytes(2).toString("hex");
  return `${slug || "organizer"}.${suffix}@felicity.org`;
};

// @desc    Create organizer account
// @route   POST /api/admin/organizers
// @access  Admin only
exports.createOrganizer = async (req, res) => {
  try {
    const { organizerName, category, description, contactEmail } = req.body;

    if (!organizerName || !category || !description || !contactEmail) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const email = generateOrganizerEmail(organizerName);
    const plainPassword = generatePassword();
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const organizer = await User.create({
      role: "organizer",
      email,
      password: hashedPassword,
      organizerName,
      category,
      description,
      contactEmail,
      isActive: true,
    });

    res.status(201).json({
      message: "Organizer created",
      organizer: {
        id: organizer._id,
        email: organizer.email,
        organizerName: organizer.organizerName,
        category: organizer.category,
        description: organizer.description,
        contactEmail: organizer.contactEmail,
        isActive: organizer.isActive,
      },
      credentials: {
        loginEmail: email,
        password: plainPassword,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    List organizers
// @route   GET /api/admin/organizers
// @access  Admin only
exports.listOrganizers = async (req, res) => {
  try {
    const organizers = await User.find({ role: "organizer" })
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({ organizers });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Enable/disable organizer
// @route   PATCH /api/admin/organizers/:id/status
// @access  Admin only
exports.updateOrganizerStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (isActive === undefined) {
      return res.status(400).json({ message: "isActive is required" });
    }

    const organizer = await User.findOne({ _id: req.params.id, role: "organizer" });

    if (!organizer) {
      return res.status(404).json({ message: "Organizer not found" });
    }

    organizer.isActive = Boolean(isActive);
    await organizer.save();

    res.json({
      message: "Organizer status updated",
      organizer: {
        id: organizer._id,
        email: organizer.email,
        organizerName: organizer.organizerName,
        isActive: organizer.isActive,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Delete organizer
// @route   DELETE /api/admin/organizers/:id
// @access  Admin only
exports.deleteOrganizer = async (req, res) => {
  try {
    const organizer = await User.findOneAndDelete({
      _id: req.params.id,
      role: "organizer",
    });

    if (!organizer) {
      return res.status(404).json({ message: "Organizer not found" });
    }

    res.json({ message: "Organizer deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Reset organizer password
// @route   POST /api/admin/organizers/:id/reset-password
// @access  Admin only
exports.resetOrganizerPassword = async (req, res) => {
  try {
    const organizer = await User.findOne({ _id: req.params.id, role: "organizer" });

    if (!organizer) {
      return res.status(404).json({ message: "Organizer not found" });
    }

    const plainPassword = generatePassword();
    organizer.password = await bcrypt.hash(plainPassword, 10);
    await organizer.save();

    res.json({
      message: "Password reset successfully",
      credentials: {
        password: plainPassword,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
