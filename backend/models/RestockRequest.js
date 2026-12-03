
const mongoose = require("mongoose");

const restockRequestSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  status: {
    type: String,
    enum: ["pending", "notified", "cancelled"],
    default: "pending"
  }
}, {
  timestamps: true
});

// Prevent duplicate pending requests for the same product and email
restockRequestSchema.index(
  { productId: 1, email: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } }
);

module.exports = mongoose.model("RestockRequest", restockRequestSchema);
