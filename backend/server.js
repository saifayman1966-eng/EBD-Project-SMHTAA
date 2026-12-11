
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

// Import routes
const productsRouter = require("./routes/products");
const authRouter = require("./routes/auth");
const fragranceProfileRouter = require("./routes/fragranceProfile");
const cartRouter = require("./routes/cart");
const reviewsRouter = require("./routes/reviews");
const wishlistRouter = require("./routes/wishlist");
const restockRouter = require("./routes/restockRoutes");
const ordersRouter = require("./routes/orders");
const OrderCancellationRequest = require("./models/OrderCancellationRequest");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// API routes
app.use("/api/products", productsRouter);
app.use("/api/auth", authRouter);
app.use("/api/fragrance-profile", fragranceProfileRouter);
app.use("/api/cart", cartRouter);
app.use("/api/reviews", reviewsRouter);
app.use("/api/wishlist", wishlistRouter);
app.use("/api/restock-requests", restockRouter);
app.use("/api/orders", ordersRouter);

const PORT = process.env.PORT || 3000;

// Start server
async function startServer() {
  const mongoUri = process.env.MONGODB_URI;

  if (mongoUri) {
    await mongoose.connect(mongoUri);
    await OrderCancellationRequest.init();
    console.log("Connected to MongoDB.");
  } else {
    console.warn("MONGODB_URI is not set; database features may not work.");
  }

  app.listen(PORT, () => {
    console.log(`Mysta backend running on port ${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start the backend:", error.message);
  process.exit(1);
});
