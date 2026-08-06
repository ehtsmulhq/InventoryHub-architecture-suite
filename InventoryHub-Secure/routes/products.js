const express = require("express");
const { body, param, query } = require("express-validator");
const Product = require("../models/Product");
const auth = require("../middleware/auth");
const requireAdmin = require("../middleware/requireAdmin");
const validate = require("../middleware/validate");

const router = express.Router();

// ============================================
// VALIDATION RULES
// ============================================
const createProductRules = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be 2-100 characters")
    .escape(),
  body("sku")
    .trim()
    .notEmpty()
    .withMessage("SKU is required")
    .isLength({ min: 3, max: 50 })
    .withMessage("SKU must be 3-50 characters")
    .matches(/^[A-Za-z0-9-_]+$/)
    .withMessage("SKU can only contain letters, numbers, hyphens, underscores"),
  body("price")
    .notEmpty()
    .withMessage("Price is required")
    .isFloat({ min: 0 })
    .withMessage("Price must be a positive number"),
  body("stock")
    .notEmpty()
    .withMessage("Stock is required")
    .isInt({ min: 0 })
    .withMessage("Stock must be a non-negative integer"),
  body("category")
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage("Category max 50 characters")
    .escape(),
];

const updateProductRules = [
  param("id").isMongoId().withMessage("Invalid product ID"),
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be 2-100 characters")
    .escape(),
  body("price")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Price must be a positive number"),
  body("stock")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Stock must be a non-negative integer"),
  body("category")
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage("Category max 50 characters")
    .escape(),
];

const listProductRules = [
  query("category").optional().trim().escape(),
  query("q").optional().trim().escape(),
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be 1-100"),
];

const idParamRule = [param("id").isMongoId().withMessage("Invalid product ID")];

// ============================================
// ROUTES
// ============================================

// List products (auth required)
router.get("/", auth, listProductRules, validate, async (req, res) => {
  try {
    const { category, q, page = 1, limit = 10 } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (q) filter.name = { $regex: q, $options: "i" };

    const products = await Product.find(filter)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await Product.countDocuments(filter);

    res.json({
      products,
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

// Admin: create product
router.post(
  "/",
  auth,
  requireAdmin,
  createProductRules,
  validate,
  async (req, res) => {
    try {
      const { name, sku, price, stock, category } = req.body;

      const existing = await Product.findOne({ sku });
      if (existing) {
        return res.status(409).json({ message: "SKU already exists" });
      }

      const product = await Product.create({
        name,
        sku,
        price,
        stock,
        category,
      });
      res.status(201).json(product);
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

// Admin: update product
router.patch(
  "/:id",
  auth,
  requireAdmin,
  updateProductRules,
  validate,
  async (req, res) => {
    try {
      // Only allow specific fields to be updated (whitelist)
      const allowedFields = ["name", "price", "stock", "category"];
      const updates = {};
      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          updates[field] = req.body[field];
        }
      }

      const product = await Product.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true,
      });

      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

// Admin: delete product
router.delete(
  "/:id",
  auth,
  requireAdmin,
  idParamRule,
  validate,
  async (req, res) => {
    try {
      const product = await Product.findByIdAndDelete(req.params.id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json({ message: "Product deleted" });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

module.exports = router;
