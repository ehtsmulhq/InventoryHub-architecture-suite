const express = require("express");
const Product = require("../models/Product");
const auth = require("../middleware/auth");
const requireAdmin = require("../middleware/requireAdmin");

const router = express.Router();

// List products (auth required)
router.get("/", auth, async (req, res) => {
  try {
    const { category, q, page = 1, limit = 10 } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (q) filter.name = { $regex: q, $options: "i" };

    const products = await Product.find(filter)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Admin: create product
router.post("/", auth, requireAdmin, async (req, res) => {
  try {
    const { name, sku, price, stock, category } = req.body;
    if (!name || !sku || price == null || stock == null) {
      return res
        .status(400)
        .json({ message: "name, sku, price, and stock are required" });
    }
    const existing = await Product.findOne({ sku });
    if (existing)
      return res.status(409).json({ message: "SKU already exists" });

    const product = await Product.create({ name, sku, price, stock, category });
    res.status(201).json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Admin: update product
router.patch("/:id", auth, requireAdmin, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Admin: delete product
router.delete("/:id", auth, requireAdmin, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json({ message: "Product deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
