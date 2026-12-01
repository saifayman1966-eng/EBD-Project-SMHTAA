const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

module.exports = function requireAuth(req, res, next) {
  const authorization = req.get("authorization") || "";
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Log in to use your shopping bag." });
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
};
