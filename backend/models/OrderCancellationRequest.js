const mongoose = require("mongoose");

const orderCancellationRequestSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
  reason: { type: String, required: true, trim: true, maxlength: 500 },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  },
  createdAt: { type: Date, default: Date.now },
  reviewedAt: Date,
});

orderCancellationRequestSchema.index({ user: 1, order: 1 }, { unique: true });

module.exports = mongoose.model("OrderCancellationRequest", orderCancellationRequestSchema);