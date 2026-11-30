const mongoose = require("mongoose");
const Product = require("../models/Product");

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// @desc    Create a new product
// @route   POST /api/products
// @access  Private (admin, purchaser)
const createProduct = async (req, res) => {
  try {
    const {
      name,
      sku,
      barcode,
      category,
      costPrice,
      sellingPrice,
      stockQuantity,
      lowStockThreshold,
      isActive,
    } = req.body;

    if (
      !name ||
      !sku ||
      costPrice === undefined ||
      sellingPrice === undefined
    ) {
      return res.status(400).json({
        message: "Name, SKU, costPrice, and sellingPrice are required",
      });
    }

    const productData = {
      name,
      sku,
      category,
      costPrice,
      sellingPrice,
      stockQuantity: stockQuantity !== undefined ? stockQuantity : 0,
      lowStockThreshold,
      isActive,
      createdBy: req.user._id,
    };

    if (barcode && String(barcode).trim() !== "") {
      productData.barcode = String(barcode).trim();
    }

    const product = await Product.create(productData);

    res.status(201).json({
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    if (error.code === 11000) {
      const duplicateField = Object.keys(error.keyPattern || {})[0] || "field";
      return res.status(400).json({
        message: `A product with this ${duplicateField} already exists`,
      });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get all products (supports search, category, and lowStock filters)
// @route   GET /api/products
// @access  Private (all authenticated roles)
const getProducts = async (req, res) => {
  try {
    const { search, category, lowStock, activeOnly } = req.query;
    const filter = {};

    if (activeOnly !== "false") {
      filter.isActive = true;
    }

    if (category) {
      filter.category = new RegExp(`^${category.trim()}$`, "i");
    }

    if (search && search.trim() !== "") {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ name: regex }, { sku: regex }, { barcode: regex }];
    }

    let products = await Product.find(filter)
      .populate("createdBy", "name email role")
      .sort({ createdAt: -1 });

    if (lowStock === "true") {
      products = products.filter((item) => item.isLowStock);
    }

    res.status(200).json({
      count: products.length,
      products,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get single product by ID
// @route   GET /api/products/:id
// @access  Private (all authenticated roles)
const getProductById = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID format" });
    }

    const product = await Product.findById(req.params.id).populate(
      "createdBy",
      "name email role",
    );

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({ product });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Update product details
// @route   PUT /api/products/:id
// @access  Private (admin, purchaser)
const updateProduct = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID format" });
    }

    const allowedFields = [
      "name",
      "sku",
      "barcode",
      "category",
      "costPrice",
      "sellingPrice",
      "stockQuantity",
      "lowStockThreshold",
      "isActive",
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === "barcode" && String(req.body[field]).trim() === "") {
          updates[field] = undefined;
        } else {
          updates[field] = req.body[field];
        }
      }
    }

    const product = await Product.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    if (error.code === 11000) {
      const duplicateField = Object.keys(error.keyPattern || {})[0] || "field";
      return res.status(400).json({
        message: `A product with this ${duplicateField} already exists`,
      });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Adjust stock quantity (set, increment, or decrement)
// @route   PATCH /api/products/:id/stock
// @access  Private (admin, purchaser)
const adjustStock = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID format" });
    }

    const { action, quantity } = req.body;
    const numericQty = Number(quantity);

    if (!["set", "increment", "decrement"].includes(action)) {
      return res.status(400).json({
        message: "Invalid action. Use 'set', 'increment', or 'decrement'",
      });
    }

    if (!Number.isFinite(numericQty) || numericQty < 0) {
      return res.status(400).json({
        message: "Quantity must be a valid non-negative number",
      });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    let updatedStock = product.stockQuantity;
    if (action === "set") {
      updatedStock = numericQty;
    } else if (action === "increment") {
      updatedStock = product.stockQuantity + numericQty;
    } else if (action === "decrement") {
      updatedStock = product.stockQuantity - numericQty;
    }

    if (updatedStock < 0) {
      return res.status(400).json({
        message: `Insufficient stock. Available stock is ${product.stockQuantity}`,
      });
    }

    product.stockQuantity = updatedStock;
    await product.save();

    res.status(200).json({
      message: "Stock updated successfully",
      product,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private (admin only)
const deleteProduct = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID format" });
    }

    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({
      message: "Product deleted successfully",
      deletedId: product._id,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  adjustStock,
  deleteProduct,
};
