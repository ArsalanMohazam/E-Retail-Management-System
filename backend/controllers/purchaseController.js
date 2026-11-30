const mongoose = require("mongoose");
const Purchase = require("../models/Purchase");
const Product = require("../models/Product");

const ALLOWED_STATUSES = ["received", "cancelled"];

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const generatePurchaseNumber = () => {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `PO-${Date.now()}-${randomDigits}`;
};

// @desc    Create a new purchase order and atomically increment product stock
// @route   POST /api/purchases
// @access  Private (admin, purchaser)
const createPurchase = async (req, res) => {
  const incrementedItems = [];

  try {
    const {
      supplierName,
      supplierPhone = "",
      supplierEmail = "",
      items,
    } = req.body;

    if (!supplierName || !supplierName.trim()) {
      return res.status(400).json({ message: "Supplier name is required" });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ message: "Purchase order must include at least one item" });
    }

    const purchaseItems = [];
    let totalCost = 0;

    for (const rawItem of items) {
      const productId = rawItem.productId || rawItem.product;
      const quantity = Number(rawItem.quantity);

      if (!productId || !isValidObjectId(productId)) {
        for (const prev of incrementedItems) {
          await Product.findByIdAndUpdate(prev.productId, {
            $inc: { stockQuantity: -prev.quantity },
            costPrice: prev.previousCostPrice,
          });
        }
        return res
          .status(400)
          .json({ message: "Each item must include a valid product ID" });
      }

      if (!Number.isInteger(quantity) || quantity < 1) {
        for (const prev of incrementedItems) {
          await Product.findByIdAndUpdate(prev.productId, {
            $inc: { stockQuantity: -prev.quantity },
            costPrice: prev.previousCostPrice,
          });
        }
        return res
          .status(400)
          .json({ message: "Item quantity must be a positive integer" });
      }

      const product = await Product.findById(productId);
      if (!product || !product.isActive) {
        for (const prev of incrementedItems) {
          await Product.findByIdAndUpdate(prev.productId, {
            $inc: { stockQuantity: -prev.quantity },
            costPrice: prev.previousCostPrice,
          });
        }
        return res.status(404).json({
          message: `Active product not found for ID: ${productId}`,
        });
      }

      const unitCost =
        rawItem.unitCost !== undefined
          ? Number(rawItem.unitCost)
          : product.costPrice;

      if (Number.isNaN(unitCost) || unitCost < 0) {
        for (const prev of incrementedItems) {
          await Product.findByIdAndUpdate(prev.productId, {
            $inc: { stockQuantity: -prev.quantity },
            costPrice: prev.previousCostPrice,
          });
        }
        return res
          .status(400)
          .json({ message: "Unit cost must be a non-negative number" });
      }

      const previousCostPrice = product.costPrice;

      await Product.findByIdAndUpdate(product._id, {
        $inc: { stockQuantity: quantity },
        costPrice: unitCost,
      });

      incrementedItems.push({
        productId: product._id,
        quantity,
        previousCostPrice,
      });

      const lineTotal = unitCost * quantity;
      totalCost += lineTotal;

      purchaseItems.push({
        product: product._id,
        name: product.name,
        sku: product.sku,
        quantity,
        unitCost,
        lineTotal,
      });
    }

    const purchase = await Purchase.create({
      purchaseNumber: generatePurchaseNumber(),
      supplierName: supplierName.trim(),
      supplierPhone: supplierPhone.trim(),
      supplierEmail: supplierEmail.trim().toLowerCase(),
      items: purchaseItems,
      totalCost,
      status: "received",
      purchasedBy: req.user._id,
    });

    await purchase.populate("purchasedBy", "name email role");

    res.status(201).json({
      message: "Purchase recorded and inventory stock updated",
      purchase,
    });
  } catch (error) {
    for (const prev of incrementedItems) {
      await Product.findByIdAndUpdate(prev.productId, {
        $inc: { stockQuantity: -prev.quantity },
        costPrice: prev.previousCostPrice,
      }).catch(() => {});
    }

    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get all purchase orders with optional status filter
// @route   GET /api/purchases
// @access  Private (admin, purchaser, auditor)
const getPurchases = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};

    if (status && status !== "all") {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid status filter" });
      }
      filter.status = status;
    }

    const purchases = await Purchase.find(filter)
      .populate("purchasedBy", "name email role")
      .sort({ createdAt: -1 });

    const totalPurchaseSpend = purchases
      .filter((p) => p.status === "received")
      .reduce((sum, p) => sum + p.totalCost, 0);

    res.status(200).json({
      count: purchases.length,
      totalPurchaseSpend,
      purchases,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get single purchase order by ID
// @route   GET /api/purchases/:id
// @access  Private (admin, purchaser, auditor)
const getPurchaseById = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid purchase ID format" });
    }

    const purchase = await Purchase.findById(req.params.id).populate(
      "purchasedBy",
      "name email role",
    );

    if (!purchase) {
      return res.status(404).json({ message: "Purchase order not found" });
    }

    res.status(200).json({ purchase });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Cancel a purchase order and safely reverse added stock
// @route   PATCH /api/purchases/:id/cancel
// @access  Private (admin)
const cancelPurchase = async (req, res) => {
  const reversedItems = [];

  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid purchase ID format" });
    }

    const purchase = await Purchase.findById(req.params.id);
    if (!purchase) {
      return res.status(404).json({ message: "Purchase order not found" });
    }

    if (purchase.status === "cancelled") {
      return res
        .status(400)
        .json({ message: "Purchase order has already been cancelled" });
    }

    for (const item of purchase.items) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.product,
          stockQuantity: { $gte: item.quantity },
        },
        {
          $inc: { stockQuantity: -item.quantity },
        },
        { new: true },
      );

      if (!updated) {
        for (const prev of reversedItems) {
          await Product.findByIdAndUpdate(prev.productId, {
            $inc: { stockQuantity: prev.quantity },
          });
        }

        return res.status(400).json({
          message: `Cannot cancel purchase: stock for "${item.name}" (${item.sku}) has already been sold below ${item.quantity} units`,
        });
      }

      reversedItems.push({
        productId: item.product,
        quantity: item.quantity,
      });
    }

    purchase.status = "cancelled";
    await purchase.save();
    await purchase.populate("purchasedBy", "name email role");

    res.status(200).json({
      message: "Purchase cancelled and inventory stock reversed",
      purchase,
    });
  } catch (error) {
    for (const prev of reversedItems) {
      await Product.findByIdAndUpdate(prev.productId, {
        $inc: { stockQuantity: prev.quantity },
      }).catch(() => {});
    }

    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = {
  createPurchase,
  getPurchases,
  getPurchaseById,
  cancelPurchase,
};
