
const express = require("express");
const router = express.Router();

const Product = require("../models/Product");
const RestockRequest = require("../models/RestockRequest");

// Create a restock notification request
router.post("/", async (req, res) => {
  try {
    const { productId, email } = req.body;

    // Validate required fields
    if (!productId || !email) {
      return res.status(400).json({
        message: "Product ID and email are required"
      });
    }

    // Validate email format
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!validEmail.test(email)) {
      return res.status(400).json({
        message: "Please provide a valid email"
      });
    }

    // Find the perfume
    const product = await Product.findById(productId);

    if (!product || !product.isActive) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    // Only accept requests for out-of-stock products
    if (product.stock > 0) {
      return res.status(400).json({
        message: "This product is currently in stock"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Save request and prevent duplicate pending requests
    const request = await RestockRequest.findOneAndUpdate(
      {
        productId: product._id,
        email: normalizedEmail,
        status: "pending"
      },
      {
        $setOnInsert: {
          productId: product._id,
          email: normalizedEmail,
          status: "pending"
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true
      }
    );

    return res.status(201).json({
      message: "You will be notified when this perfume is restocked",
      request
    });

  } catch (error) {
    console.error("Restock request error:", error);

    return res.status(500).json({
      message: "Unable to create restock request"
    });
  }
});

module.exports = router;
