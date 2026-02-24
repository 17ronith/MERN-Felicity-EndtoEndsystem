const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["participant", "organizer", "admin"],
      required: true,
    },

    firstName: {
      type: String,
      required: function () {
        return this.role === "participant";
      },
    },

    lastName: {
      type: String,
      required: function () {
        return this.role === "participant";
      },
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    participantType: {
      type: String,
      enum: ["IIIT", "NON-IIIT"],
      required: function () {
        return this.role === "participant";
      },
    },

    collegeName: {
      type: String,
      required: function () {
        return this.role === "participant";
      },
    },

    contactNumber: {
      type: String,
      required: function () {
        return this.role === "participant";
      },
    },

    password: {
      type: String,
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // organizer fields
    organizerName: {
      type: String,
      required: function () {
        return this.role === "organizer";
      },
    },
    category: {
      type: String,
      required: function () {
        return this.role === "organizer";
      },
    },
    description: {
      type: String,
      required: function () {
        return this.role === "organizer";
      },
    },
    contactEmail: {
      type: String,
      required: function () {
        return this.role === "organizer";
      },
      lowercase: true,
      trim: true,
    },
    discordWebhookUrl: {
      type: String,
      default: "",
    },

    organizerScore: {
      type: Number,
      default: 0,
    },
    organizerScoreHistory: [
      {
        score: {
          type: Number,
          required: true,
        },
        recordedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // preferences (used later)
    interests: [String],
    followedOrganizers: [
      { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
