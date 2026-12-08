const express = require("express");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const OrderCancellationRequest = require("../models/OrderCancellationRequest");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

router.use(requireAuth, (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: "The database is unavailable." });
  }
  return next();
});

router.get("/", async (req, res) => {
  try {
    const user = req.userId;
    const [orders, requests] = await Promise.all([
      Order.find({ user }).select("items.name items.quantity status total createdAt")
        .sort({ createdAt: -1 }).lean(),
      OrderCancellationRequest.find({ user }).select("order status").lean(),
    ]);

    const statuses = new Map(requests.map((request) => [String(request.order), request.status]));
    return res.json({
      orders: orders.map((order) => ({
        id: order._id,
        items: order.items,
        status: order.status,
        total: order.total,
        createdAt: order.createdAt,
        cancellationStatus: statuses.get(String(order._id)) ?? null,
      })),
    });
  } catch (error) {
    console.error("Failed to load orders:", error.message);
    return res.status(500).json({ message: "Could not load your orders." });
  }
});

router.post("/:orderId/cancellation-requests", async (req, res) => {
  const { orderId } = req.params;
  const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";

  if (!mongoose.isObjectIdOrHexString(orderId)) {
    return res.status(400).json({ message: "Choose a valid order." });
  }
  if (!reason || reason.length > 500) {
    return res.status(400).json({ message: "Enter a reason of 1 to 500 characters." });
  }

  try {
    const user = req.userId;
    const order = await Order.findOne({ _id: orderId, user }).select("status").lean();
    if (!order) return res.status(404).json({ message: "Order not found." });
    if (order.status !== "placed") {
      return res.status(409).json({ message: "Cancellation requests are available for placed orders awaiting processing." });
    }

    const request = await OrderCancellationRequest.create({ user, order: order._id, reason });
    return res.status(201).json({
      cancellationStatus: request.status,
      message: "Your cancellation request was submitted for review.",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "A cancellation request already exists for this order." });
    }
    console.error("Failed to save cancellation request:", error.message);
    return res.status(500).json({ message: "Could not submit your cancellation request." });
  }
});

module.exports = router;