const mongoose = require("mongoose");
const User = require("../models/User");

// @desc    Get current user profile
// @route   GET /api/users/me
// @access  Protected
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-password")
      .populate("followedOrganizers", "organizerName category description");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Update preferences (interests + followed organizers)
// @route   PUT /api/users/me/preferences
// @access  Participant only
exports.updatePreferences = async (req, res) => {
  try {
    const { interests, followedOrganizers } = req.body;

    const existingUser = await User.findById(req.user.id).select("followedOrganizers");
    if (!existingUser) {
      return res.status(404).json({ message: "User not found" });
    }
    const previousIds = (existingUser.followedOrganizers || []).map((entry) =>
      entry.toString()
    );

    const update = {};
    if (Array.isArray(interests)) {
      update.interests = interests.map((item) => String(item).trim()).filter(Boolean);
    }
    if (Array.isArray(followedOrganizers)) {
      update.followedOrganizers = followedOrganizers
        .map((entry) => String(entry))
        .filter((entry) => mongoose.Types.ObjectId.isValid(entry));
    }

    const user = await User.findByIdAndUpdate(req.user.id, update, {
      new: true,
      runValidators: true,
    }).select("-password");

    const updatedIds = (user.followedOrganizers || []).map((entry) => entry.toString());
    const impactedIds = Array.from(new Set([...previousIds, ...updatedIds]));

    await Promise.all(
      impactedIds.map(async (organizerId) => {
        const followerCount = await User.countDocuments({
          followedOrganizers: organizerId,
        });
        await User.updateOne(
          { _id: organizerId, role: "organizer" },
          {
            organizerScore: followerCount,
            $push: {
              organizerScoreHistory: {
                score: followerCount,
                recordedAt: new Date(),
              },
            },
          }
        );
      })
    );

    res.json({
      message: "Preferences updated",
      user,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Update participant profile fields
// @route   PUT /api/users/me/profile
// @access  Participant only
exports.updateProfile = async (req, res) => {
  try {
    const { firstName, lastName, contactNumber, collegeName } = req.body;

    const update = {
      firstName,
      lastName,
      contactNumber,
      collegeName,
    };

    const user = await User.findByIdAndUpdate(req.user.id, update, {
      new: true,
      runValidators: true,
    }).select("-password");

    res.json({
      message: "Profile updated",
      user,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Update organizer profile fields
// @route   PUT /api/users/me/organizer-profile
// @access  Organizer only
exports.updateOrganizerProfile = async (req, res) => {
  try {
    const {
      organizerName,
      category,
      description,
      contactEmail,
      contactNumber,
      discordWebhookUrl,
    } = req.body;

    const update = {
      organizerName,
      category,
      description,
      contactEmail,
      contactNumber,
      discordWebhookUrl,
    };

    const user = await User.findByIdAndUpdate(req.user.id, update, {
      new: true,
      runValidators: true,
    }).select("-password");

    res.json({
      message: "Organizer profile updated",
      user,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    List organizers (public)
// @route   GET /api/users/organizers
// @access  Public
exports.listOrganizers = async (req, res) => {
  try {
    const organizers = await User.find({ role: "organizer", isActive: true })
      .select("organizerName category description contactEmail organizerScore")
      .sort({ organizerScore: -1, organizerName: 1 });

    res.json({ organizers });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
