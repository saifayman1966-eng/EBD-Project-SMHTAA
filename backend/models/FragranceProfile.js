const mongoose = require("mongoose");

const fragranceProfileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true,
  },
  preferences: {
    type: [
      {
        type: String,
        enum: ["sweet", "fresh", "woody", "floral", "citrus", "spicy"],
      },
    ],
    default: [],
  },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("FragranceProfile", fragranceProfileSchema);
