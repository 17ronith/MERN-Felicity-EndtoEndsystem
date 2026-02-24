const mongoose = require("mongoose");

const teamMessageSchema = new mongoose.Schema(
  {
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      trim: true,
    },
    attachment: {
      type: {
        type: String,
        enum: ["link", "file"],
      },
      url: String,
      name: String,
    },
  },
  { timestamps: true }
);

teamMessageSchema.index({ team: 1, createdAt: -1 });

module.exports = mongoose.model("TeamMessage", teamMessageSchema);
