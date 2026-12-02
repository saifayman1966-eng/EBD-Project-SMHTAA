const express = require("express");
const mongoose = require("mongoose");
const Review = require("../models/Review");
const Product = require("../models/Product");
const Order = require("../models/Order");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

function databaseUnavailable(res) {
  if (mongoose.connection.readyState === 1) return false;
  res.status(503).json({ message: "The database is unavailable." });
  return true;
}

function serializeReview(review) {
  return {
    id: review._id,
    userName: review.user?.name || "Mysta customer",
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
  };
}

// GET /api/reviews/product/:productId — all reviews for one perfume, newest first
router.get("/product/:productId", async (req, res) => {
  if (databaseUnavailable(res)) return;
  const { productId } = req.params;

  if (!mongoose.isValidObjectId(productId)) {
    return res.status(400).json({ message: "Choose a valid perfume." });
  }

  try {
    const reviews = await Review.find({ product: productId })
      .sort({ createdAt: -1 })
      .populate("user", "name");

    const count = reviews.length;
    const average = count
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / count) * 10) / 10
      : 0;

    return res.status(200).json({
      reviews: reviews.map(serializeReview),
      summary: { count, average },
    });
  } catch (error) {
    console.error("Failed to load reviews:", error.message);
    return res.status(500).json({ message: "Could not load reviews." });
  }
});

// POST /api/reviews — save a rating and comment (logged-in customers who bought the perfume)
router.post("/", requireAuth, async (req, res) => {
  if (databaseUnavailable(res)) return;

  const { productId } = req.body;
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || "").trim();

  if (!mongoose.isValidObjectId(productId)) {
    return res.status(400).json({ message: "Choose a valid perfume." });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Choose a rating from 1 to 5 stars." });
  }
  if (!comment) {
    return res.status(400).json({ message: "Write a short comment about the perfume." });
  }
  if (comment.length > 1000) {
    return res.status(400).json({ message: "Keep your comment under 1000 characters." });
  }

  try {
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) return res.status(404).json({ message: "Perfume not found." });

    const hasBought = await Order.exists({
      user: req.userId,
      "items.product": productId,
      status: { $ne: "cancelled" },
    });
    if (!hasBought) {
      return res.status(403).json({ message: "You can only review perfumes you have bought." });
    }

    const review = await Review.create({
      user: req.userId,
      product: productId,
      rating,
      comment,
    });
    await review.populate("user", "name");

    return res.status(201).json({
      review: serializeReview(review),
      message: "Thank you! Your review was saved.",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "You have already reviewed this perfume." });
    }
    console.error("Failed to save review:", error.message);
    return res.status(500).json({ message: "Could not save your review." });
  }
});

module.exports = router;
