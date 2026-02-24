const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
    },

    location: {
      type: String,
      required: true,
    },

    type: {
      type: String,
      enum: ["normal", "merchandise"],
      required: true,
    },

    eligibility: {
      type: String,
      enum: ["all", "iiit-only", "external-only"],
      default: "all",
    },

    registrationDeadline: {
      type: Date,
      required: true,
    },

    registrationLimit: {
      type: Number,
      default: 0, // 0 = unlimited
    },

    registrationFee: {
      type: Number,
      default: 0,
    },

    tags: [String],

    registrationForm: [
      {
        label: String,
        fieldType: String,
        required: Boolean,
        options: [String],
        order: Number,
        placeholder: String,
      },
    ],

    merchandiseItems: [
      {
        name: String,
        variants: [
          {
            size: String,
            color: String,
            price: Number,
            stock: Number,
          },
        ],
        stock: Number,
      },
    ],

    purchaseLimitPerParticipant: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ["draft", "published", "ongoing", "completed", "closed"],
      default: "draft",
    },

    teamSettings: {
      enabled: {
        type: Boolean,
        default: false,
      },
      minSize: {
        type: Number,
        default: 1,
      },
      maxSize: {
        type: Number,
        default: 1,
      },
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Event", eventSchema);
