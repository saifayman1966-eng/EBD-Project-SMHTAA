const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const Wishlist = require("../models/Wishlist");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

function databaseUnavailable(res) {
  if (mongoose.connection.readyState === 1) return false;
  res.status(503).json({ message: "The database is unavailable." });
  return true;
}

function serializeWishlist(wishlist) {
  return (wishlist?.products || [])
    .filter(Boolean)
    .map((product) => ({
      id: product._id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl || "",
      scentNotes: product.scentNotes || [],
    }));
}

async function getWishlist(userId) {
  const wishlist = await Wishlist.findOne({ user: userId }).populate(
    "products",
    "name price imageUrl scentNotes"
  );
  return serializeWishlist(wishlist);
}

router.get("/", requireAuth, async (req, res) => {
  if (databaseUnavailable(res)) return;
  try {
    return res.status(200).json({ products: await getWishlist(req.userId) });
  } catch (error) {
    console.error("Failed to load wishlist:", error.message);
    return res.status(500).json({ message: "Could not load your wishlist." });
  }
});

router.post("/items", requireAuth, async (req, res) => {
  if (databaseUnavailable(res)) return;
  const { productId } = req.body;
  if (!mongoose.isValidObjectId(productId)) {
    return res.status(400).json({ message: "Choose a valid perfume." });
  }

  try {
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) return res.status(404).json({ message: "Perfume not found." });

    let wishlist = await Wishlist.findOne({ user: req.userId });
    if (!wishlist) wishlist = new Wishlist({ user: req.userId, products: [] });
    if (!wishlist.products.some((savedId) => savedId.toString() === productId)) {
      wishlist.products.push(product._id);
      wishlist.updatedAt = new Date();
      await wishlist.save();
    }

    return res.status(200).json({ products: await getWishlist(req.userId) });
  } catch (error) {
    console.error("Failed to save wishlist item:", error.message);
    return res.status(500).json({ message: "Could not save this perfume." });
  }
});

router.delete("/items/:productId", requireAuth, async (req, res) => {
  if (databaseUnavailable(res)) return;
  const { productId } = req.params;
  if (!mongoose.isValidObjectId(productId)) {
    return res.status(400).json({ message: "Choose a valid perfume." });
  }

  try {
    const wishlist = await Wishlist.findOne({ user: req.userId });
    if (wishlist) {
      wishlist.products = wishlist.products.filter(
        (savedId) => savedId.toString() !== productId
      );
      wishlist.updatedAt = new Date();
      await wishlist.save();
    }
    return res.status(200).json({ products: await getWishlist(req.userId) });
  } catch (error) {
    console.error("Failed to remove wishlist item:", error.message);
    return res.status(500).json({ message: "Could not remove this perfume." });
  }
});

module.exports = router;
