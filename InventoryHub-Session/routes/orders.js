const express = require("express");
const Order = require("../models/Order");
const Product = require("../models/Product");
const auth = require("../middleware/auth");

const router = express.Router();

router.use(auth);

// Create order
router.post("/", async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Order items are required" });
    }

    const productIds = items.map((i) => i.product);
    const products = await Product.find({ _id: { $in: productIds } });
    const productMap = new Map(products.map((p) => [p._id.toString(), p]));

    let total = 0;
    for (const item of items) {
      const prod = productMap.get(item.product);
      if (!prod)
        return res
          .status(400)
          .json({ message: `Product not found: ${item.product}` });
      if (item.quantity > prod.stock) {
        return res
          .status(409)
          .json({ message: `Insufficient stock for SKU ${prod.sku}` });
      }
      total += prod.price * item.quantity;
    }

    // Deduct stock
    for (const item of items) {
      const prod = productMap.get(item.product);
      prod.stock -= item.quantity;
      await prod.save();
    }

    const orderItems = items.map((i) => {
      const prod = productMap.get(i.product);
      return { product: prod._id, quantity: i.quantity, price: prod.price };
    });

    const order = await Order.create({
      user: req.user.userId,
      items: orderItems,
      total,
      status: "pending",
    });

    res.status(201).json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// List orders for current user
router.get("/", async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = { user: req.user.userId };
    if (status) filter.status = status;

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .populate("items.product", "name sku price");

    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get single order
router.get("/:id", async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user.userId,
    }).populate("items.product", "name sku price");
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
