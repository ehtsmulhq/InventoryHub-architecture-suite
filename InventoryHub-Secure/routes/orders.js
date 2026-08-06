const express = require("express");
const { body, param, query } = require("express-validator");
const Order = require("../models/Order");
const Product = require("../models/Product");
const auth = require("../middleware/auth");
const validate = require("../middleware/validate");

const router = express.Router();

// All routes require authentication
router.use(auth);

// ============================================
// VALIDATION RULES
// ============================================
const createOrderRules = [
  body("items")
    .isArray({ min: 1 })
    .withMessage("Items must be a non-empty array"),
  body("items.*.product")
    .isMongoId()
    .withMessage("Each item must have a valid product ID"),
  body("items.*.quantity")
    .isInt({ min: 1, max: 1000 })
    .withMessage("Quantity must be 1-1000"),
];

const listOrderRules = [
  query("status")
    .optional()
    .isIn(["pending", "paid", "cancelled"])
    .withMessage("Status must be pending, paid, or cancelled"),
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be 1-100"),
];

const idParamRule = [param("id").isMongoId().withMessage("Invalid order ID")];

// ============================================
// ROUTES
// ============================================

// Create order
router.post("/", createOrderRules, validate, async (req, res) => {
  try {
    const { items } = req.body;

    const productIds = items.map((i) => i.product);
    const products = await Product.find({ _id: { $in: productIds } });
    const productMap = new Map(products.map((p) => [p._id.toString(), p]));

    // Validate all products exist and have sufficient stock
    let total = 0;
    for (const item of items) {
      const prod = productMap.get(item.product);
      if (!prod) {
        return res
          .status(400)
          .json({ message: `Product not found: ${item.product}` });
      }
      if (item.quantity > prod.stock) {
        return res
          .status(409)
          .json({ message: `Insufficient stock for SKU ${prod.sku}` });
      }
      total += prod.price * item.quantity;
    }

    // Deduct stock (Atomic operation to prevent race conditions)
    // Note: In a production environment with a MongoDB Replica Set, 
    // this should be wrapped in a mongoose session/transaction.
    for (const item of items) {
      const prod = productMap.get(item.product);
      const updatedProduct = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
      
      if (!updatedProduct) {
        return res.status(409).json({ message: `Concurrency error: Insufficient stock for SKU ${prod.sku} during checkout` });
      }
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
router.get("/", listOrderRules, validate, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = { user: req.user.userId };
    if (status) filter.status = status;

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .populate("items.product", "name sku price");

    const total = await Order.countDocuments(filter);

    res.json({
      orders,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get single order
router.get("/:id", idParamRule, validate, async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user.userId,
    }).populate("items.product", "name sku price");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
