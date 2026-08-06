const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    sku: { type: String, required: true, unique: true },
    price: { type: Number, required: true },
    stock: { type: Number, required: true, min: 0 },
    category: { type: String, default: "general" },
  },
  { timestamps: true }
);

productSchema.index({ category: 1 });
productSchema.index({ name: "text" }); // Text index for search

module.exports = mongoose.model("Product", productSchema);
