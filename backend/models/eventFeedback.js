const mongoose = require("mongoose");

const eventFeedbackSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    participant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

eventFeedbackSchema.index({ event: 1, participant: 1 }, { unique: true });

eventFeedbackSchema.index({ event: 1, rating: 1 });

module.exports = mongoose.model("EventFeedback", eventFeedbackSchema);
