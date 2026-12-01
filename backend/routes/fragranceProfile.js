const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const FragranceProfile = require("../models/FragranceProfile");
const Product = require("../models/Product");

const router = express.Router();
const allowedPreferences = ["sweet", "fresh", "woody", "floral", "citrus", "spicy"];
const preferenceNotes = {
  sweet: ["sweet", "vanilla", "vanila", "tonka", "sugar", "amber", "honey", "cacao", "cocoa", "almond", "coffee", "coconut", "whiskey", "dried fruit"],
  fresh: ["fresh", "mint", "apple", "grapefruit", "lemon", "bergamot", "sage", "juniper", "lavender", "white peach"],
  woody: ["woody", "wood", "cedar", "vetiver", "agarwood", "oud", "oakmoss", "sandalwood", "cashmere wood", "amberwood", "guaiac", "leather", "tobacco"],
  floral: ["floral", "rose", "jasmine", "geranium", "orange blossom", "orchid", "ylang", "tiare", "iris", "lavender", "violet", "blossom", "yasmine"],
  citrus: ["citrus", "lemon", "bergamot", "grapefruit", "mandarin", "mandrin", "orange"],
  spicy: ["spicy", "spice", "saffron", "ginger", "cardamom", "pepper", "cinnamon", "anise"],
};

function authenticate(req, res, next) {
  const authorization = req.get("authorization") || "";
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Log in to save your fragrance preferences." });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: "JWT_SECRET is not configured." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload.userId || !mongoose.isValidObjectId(payload.userId)) {
      return res.status(401).json({ message: "Your login token is invalid." });
    }
    req.userId = payload.userId;
    return next();
  } catch {
    return res.status(401).json({ message: "Your login session has expired. Please log in again." });
  }
}

router.post("/", authenticate, async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: "The database is unavailable." });
  }

  const { preferences } = req.body;
  if (
    !Array.isArray(preferences) ||
    preferences.length === 0 ||
    preferences.some((item) => typeof item !== "string" || !allowedPreferences.includes(item))
  ) {
    return res.status(400).json({
      message: `Choose at least one preference: ${allowedPreferences.join(", ")}.`,
    });
  }

  try {
    const cleanPreferences = [...new Set(preferences)];
    const profile = await FragranceProfile.findOneAndUpdate(
      { user: req.userId },
      { $set: { preferences: cleanPreferences, updatedAt: new Date() } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).lean();

    const products = await Product.find({ isActive: true }).lean();
    const recommendations = products
      .map((product) => {
        const scentDetails = [
          ...(product.fragranceFamilies || []),
          ...(product.scentNotes || []),
          ...(product.notePyramid?.top || []),
          ...(product.notePyramid?.middle || []),
          ...(product.notePyramid?.base || []),
        ].map((item) => String(item).toLowerCase());
        const matchedPreferences = cleanPreferences.filter((preference) => {
          const terms = preferenceNotes[preference] || [preference];
          return scentDetails.some((detail) =>
            terms.some((term) => detail.includes(term))
          );
        });
        return { product, matchedPreferences, score: matchedPreferences.length };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name))
      .map(({ product, matchedPreferences }) => ({ ...product, matchedPreferences }));

    return res.status(200).json({
      preferences: profile.preferences,
      recommendations,
      message: recommendations.length ? undefined : "No exact matches yet. Try selecting more scent preferences.",
    });
  } catch (error) {
    console.error("Failed to save fragrance profile:", error);
    return res.status(500).json({ message: "Could not save your fragrance preferences." });
  }
});

module.exports = router;
