const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema(
  {
    participant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },

    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
    },

    status: {
      type: String,
      enum: ["registered", "attended"],
      default: "registered",
    },
    ticketId: {
      type: String,
      unique: true,
    },
    qrCodeData: {
      type: String,
    },
    qrCodeImage: {
      type: String,
    },
    ticketFile: {
      type: String,
    },
    formData: {
      type: mongoose.Schema.Types.Mixed,
    },
    merchandiseSelection: {
      itemName: String,
      size: String,
      color: String,
      price: Number,
      quantity: Number,
    },
    checkedInAt: {
      type: Date,
    },
    checkedInBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    checkedInMethod: {
      type: String,
      enum: ["qr", "manual", "self"],
    },
    attendanceLog: [
      {
        action: {
          type: String,
          enum: ["check-in", "manual-override", "manual-uncheck"],
          required: true,
        },
        by: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        at: {
          type: Date,
          required: true,
        },
        method: {
          type: String,
          enum: ["qr", "manual", "self"],
        },
        note: String,
      },
    ],
  },
  { timestamps: true }
);

// index to query participant registrations quickly
registrationSchema.index({ participant: 1, event: 1 });

module.exports = mongoose.model("Registration", registrationSchema);
