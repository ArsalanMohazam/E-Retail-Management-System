const mongoose = require("mongoose");
const Sale = require("../models/Sale");
const Product = require("../models/Product");

const ALLOWED_PAYMENT_METHODS = ["cash", "card", "bank_transfer"];
const ALLOWED_STATUSES = ["completed", "refunded"];

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const generateInvoiceNumber = () => {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `INV-${Date.now()}-${randomDigits}`;
};

// @desc    Create a new sale and atomically deduct product stock
// @route   POST /api/sales
// @access  Private (admin, seller)
const createSale = async (req, res) => {
  const deductedItems = [];

  try {
    const {
      items,
      customerName,
      customerPhone,
      discount = 0,
      tax = 0,
      paymentMethod = "cash",
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ message: "Sale must include at least one item" });
    }

    if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({
        message: `Invalid payment method. Allowed: ${ALLOWED_PAYMENT_METHODS.join(", ")}`,
      });
    }

    const numericDiscount = Number(discount);
    const numericTax = Number(tax);

    if (
      Number.isNaN(numericDiscount) ||
      numericDiscount < 0 ||
      Number.isNaN(numericTax) ||
      numericTax < 0
    ) {
      return res
        .status(400)
        .json({ message: "Discount and tax must be non-negative numbers" });
    }

    const saleItems = [];
    let subtotal = 0;

    for (const rawItem of items) {
      const productId = rawItem.productId || rawItem.product;
      const quantity = Number(rawItem.quantity);

      if (!productId || !isValidObjectId(productId)) {
        return res
          .status(400)
          .json({ message: "Each item must include a valid product ID" });
      }

      if (!Number.isInteger(quantity) || quantity < 1) {
        return res
          .status(400)
          .json({ message: "Item quantity must be a positive integer" });
      }

      const product = await Product.findById(productId);
      if (!product || !product.isActive) {
        return res.status(404).json({
          message: `Active product not found for ID: ${productId}`,
        });
      }

      // Atomic conditional stock deduction to prevent negative inventory
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: product._id,
          isActive: true,
          stockQuantity: { $gte: quantity },
        },
        {
          $inc: { stockQuantity: -quantity },
        },
        {
          new: true,
        },
      );

      if (!updatedProduct) {
        // Rollback any stock deducted for earlier items in this request
        for (const prev of deductedItems) {
          await Product.findByIdAndUpdate(prev.productId, {
            $inc: { stockQuantity: prev.quantity },
          });
        }

        return res.status(400).json({
          message: `Insufficient stock for "${product.name}" (SKU: ${product.sku}). Available: ${product.stockQuantity}, Requested: ${quantity}`,
        });
      }

      deductedItems.push({
        productId: product._id,
        quantity,
      });

      const unitPrice = product.sellingPrice;
      const lineTotal = unitPrice * quantity;
      subtotal += lineTotal;

      saleItems.push({
        product: product._id,
        name: product.name,
        sku: product.sku,
        quantity,
        unitPrice,
        lineTotal,
      });
    }

    const totalAmount = Math.max(0, subtotal - numericDiscount + numericTax);

    const sale = await Sale.create({
      invoiceNumber: generateInvoiceNumber(),
      customerName: customerName?.trim() || "Walk-in Customer",
      customerPhone: customerPhone?.trim() || "",
      items: saleItems,
      subtotal,
      discount: numericDiscount,
      tax: numericTax,
      totalAmount,
      paymentMethod,
      status: "completed",
      soldBy: req.user._id,
    });

    await sale.populate("soldBy", "name email role");

    res.status(201).json({
      message: "Sale completed successfully",
      sale,
    });
  } catch (error) {
    // Rollback any stock deducted if an unexpected error occurs
    for (const prev of deductedItems) {
      await Product.findByIdAndUpdate(prev.productId, {
        $inc: { stockQuantity: prev.quantity },
      }).catch(() => {});
    }

    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get all sales with optional filters
// @route   GET /api/sales
// @access  Private (admin, seller, auditor)
const getSales = async (req, res) => {
  try {
    const { status, paymentMethod } = req.query;
    const filter = {};

    if (status && status !== "all") {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid status filter" });
      }
      filter.status = status;
    }

    if (paymentMethod && paymentMethod !== "all") {
      if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
        return res
          .status(400)
          .json({ message: "Invalid payment method filter" });
      }
      filter.paymentMethod = paymentMethod;
    }

    const sales = await Sale.find(filter)
      .populate("soldBy", "name email role")
      .sort({ createdAt: -1 });

    const totalRevenue = sales
      .filter((s) => s.status === "completed")
      .reduce((sum, s) => sum + s.totalAmount, 0);

    res.status(200).json({
      count: sales.length,
      totalRevenue,
      sales,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get single sale by ID
// @route   GET /api/sales/:id
// @access  Private (admin, seller, auditor)
const getSaleById = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid sale ID format" });
    }

    const sale = await Sale.findById(req.params.id).populate(
      "soldBy",
      "name email role",
    );

    if (!sale) {
      return res.status(404).json({ message: "Sale not found" });
    }

    res.status(200).json({ sale });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Refund a completed sale and restore product stock
// @route   PATCH /api/sales/:id/refund
// @access  Private (admin)
const refundSale = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid sale ID format" });
    }

    const sale = await Sale.findById(req.params.id);
    if (!sale) {
      return res.status(404).json({ message: "Sale not found" });
    }

    if (sale.status === "refunded") {
      return res
        .status(400)
        .json({ message: "Sale has already been refunded" });
    }

    for (const item of sale.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stockQuantity: item.quantity },
      });
    }

    sale.status = "refunded";
    await sale.save();
    await sale.populate("soldBy", "name email role");

    res.status(200).json({
      message: "Sale refunded and product stock restored",
      sale,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = {
  createSale,
  getSales,
  getSaleById,
  refundSale,
};
