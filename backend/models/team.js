const mongoose = require("mongoose");

const teamMemberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["invited", "accepted"],
      default: "invited",
    },
    joinedAt: {
      type: Date,
    },
  },
  { _id: false }
);

const teamSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    leader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    size: {
      type: Number,
      required: true,
      min: 1,
    },
    inviteCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["forming", "complete"],
      default: "forming",
    },
    members: [teamMemberSchema],
    formData: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  { timestamps: true }
);

teamSchema.index({ event: 1, leader: 1 });

module.exports = mongoose.model("Team", teamSchema);
