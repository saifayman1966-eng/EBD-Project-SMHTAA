const express = require("express");
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Product = require("../models/Product");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

function databaseUnavailable(res) {
  if (mongoose.connection.readyState === 1) return false;
  res.status(503).json({ message: "The database is unavailable." });
  return true;
}

function serializeCart(cart) {
  const items = (cart?.items || [])
    .filter((item) => item.product)
    .map((item) => ({
      productId: item.product._id,
      name: item.product.name,
      price: item.product.price,
      stock: item.product.stock,
      imageUrl: item.product.imageUrl || "",
      scentNotes: item.product.scentNotes || [],
      quantity: item.quantity,
      lineTotal: item.product.price * item.quantity,
    }));

  return {
    items,
    subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0),
  };
}

async function getPopulatedCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate(
    "items.product",
    "name price stock imageUrl scentNotes"
  );
  return serializeCart(cart);
}

function validQuantity(quantity) {
  return Number.isInteger(quantity) && quantity > 0;
}

router.get("/", requireAuth, async (req, res) => {
  if (databaseUnavailable(res)) return;
  try {
    const cart = await getPopulatedCart(req.userId);
    return res.status(200).json({ cart });
  } catch (error) {
    console.error("Failed to load cart:", error.message);
    return res.status(500).json({ message: "Could not load your shopping bag." });
  }
});

router.post("/items", requireAuth, async (req, res) => {
  if (databaseUnavailable(res)) return;
  const { productId } = req.body;
  const quantity = req.body.quantity ?? 1;

  if (!mongoose.isValidObjectId(productId) || !validQuantity(quantity)) {
    return res.status(400).json({ message: "Choose a valid perfume and quantity." });
  }

  try {
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) return res.status(404).json({ message: "Perfume not found." });

    let cart = await Cart.findOne({ user: req.userId });
    if (!cart) cart = new Cart({ user: req.userId, items: [] });

    const existingItem = cart.items.find((item) => item.product.toString() === productId);
    const nextQuantity = (existingItem?.quantity || 0) + quantity;
    if (product.stock < nextQuantity) {
      return res.status(409).json({ message: `${product.name} has only ${product.stock} available.` });
    }

    if (existingItem) existingItem.quantity = nextQuantity;
    else cart.items.push({ product: product._id, quantity });
    cart.updatedAt = new Date();
    await cart.save();

    return res.status(200).json({ cart: await getPopulatedCart(req.userId) });
  } catch (error) {
    console.error("Failed to add cart item:", error.message);
    return res.status(500).json({ message: "Could not add the perfume to your bag." });
  }
});

router.patch("/items/:productId", requireAuth, async (req, res) => {
  if (databaseUnavailable(res)) return;
  const { productId } = req.params;
  const { quantity } = req.body;

  if (!mongoose.isValidObjectId(productId) || !validQuantity(quantity)) {
    return res.status(400).json({ message: "Enter a valid quantity." });
  }

  try {
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) return res.status(404).json({ message: "Perfume not found." });
    if (quantity > product.stock) {
      return res.status(409).json({ message: `${product.name} has only ${product.stock} available.` });
    }

    const cart = await Cart.findOne({ user: req.userId });
    const item = cart?.items.find((entry) => entry.product.toString() === productId);
    if (!item) return res.status(404).json({ message: "That perfume is not in your bag." });

    item.quantity = quantity;
    cart.updatedAt = new Date();
    await cart.save();
    return res.status(200).json({ cart: await getPopulatedCart(req.userId) });
  } catch (error) {
    console.error("Failed to update cart item:", error.message);
    return res.status(500).json({ message: "Could not update the quantity." });
  }
});

router.delete("/items/:productId", requireAuth, async (req, res) => {
  if (databaseUnavailable(res)) return;
  if (!mongoose.isValidObjectId(req.params.productId)) {
    return res.status(400).json({ message: "Choose a valid perfume." });
  }

  try {
    const cart = await Cart.findOne({ user: req.userId });
    if (!cart) return res.status(200).json({ cart: serializeCart(null) });

    cart.items = cart.items.filter(
      (item) => item.product.toString() !== req.params.productId
    );
    cart.updatedAt = new Date();
    await cart.save();
    return res.status(200).json({ cart: await getPopulatedCart(req.userId) });
  } catch (error) {
    console.error("Failed to remove cart item:", error.message);
    return res.status(500).json({ message: "Could not remove the perfume." });
  }
});

router.post("/checkout", requireAuth, async (req, res) => {
  if (databaseUnavailable(res)) return;

  const deliveryDetails = {
    recipientName: String(req.body.recipientName || "").trim(),
    phone: String(req.body.phone || "").trim(),
    address: String(req.body.address || "").trim(),
  };
  if (!deliveryDetails.recipientName || !deliveryDetails.phone || !deliveryDetails.address) {
    return res.status(400).json({ message: "Enter your name, phone number, and delivery address." });
  }

  const session = await mongoose.startSession();
  let placedOrder;
  try {
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ user: req.userId }).session(session);
      if (!cart || cart.items.length === 0) {
        const error = new Error("Your shopping bag is empty.");
        error.status = 400;
        throw error;
      }

      const orderItems = [];
      for (const item of cart.items) {
        const product = await Product.findOne({
          _id: item.product,
          isActive: true,
          stock: { $gte: item.quantity },
        }).session(session);
        if (!product) {
          const error = new Error("A perfume in your bag is unavailable or has insufficient stock. Update your bag and try again.");
          error.status = 409;
          throw error;
        }

        const stockUpdate = await Product.updateOne(
          { _id: product._id, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { session }
        );
        if (stockUpdate.modifiedCount !== 1) {
          const error = new Error(`${product.name} no longer has enough stock.`);
          error.status = 409;
          throw error;
        }

        orderItems.push({
          product: product._id,
          name: product.name,
          unitPrice: product.price,
          quantity: item.quantity,
        });
      }

      const total = orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      const [order] = await Order.create(
        [{ user: req.userId, items: orderItems, deliveryDetails, total }],
        { session }
      );
      cart.items = [];
      cart.updatedAt = new Date();
      await cart.save({ session });
      placedOrder = { id: order._id, total: order.total, status: order.status };
    });

    return res.status(201).json({
      order: placedOrder,
      cart: await getPopulatedCart(req.userId),
      message: "Your order has been placed.",
    });
  } catch (error) {
    console.error("Checkout failed:", error.message);
    return res.status(error.status || 500).json({
      message: error.status ? error.message : "Could not place your order.",
    });
  } finally {
    await session.endSession();
  }
});

module.exports = router;
