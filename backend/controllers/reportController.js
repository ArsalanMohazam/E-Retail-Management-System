const Sale = require("../models/Sale");
const Purchase = require("../models/Purchase");
const Product = require("../models/Product");
const User = require("../models/User");

// @desc    Get executive overview metrics for dashboard KPIs & audit summary
// @route   GET /api/reports/overview
// @access  Private (admin, auditor)
const getDashboardOverview = async (req, res) => {
  try {
    const [
      salesSummaryAgg,
      purchaseSummaryAgg,
      inventorySummaryAgg,
      topProductsAgg,
      recentSales,
      activeUsersCount,
    ] = await Promise.all([
      Sale.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            amount: { $sum: "$grandTotal" },
            taxCollected: { $sum: "$tax" },
            discountsGiven: { $sum: "$discount" },
          },
        },
      ]),
      Purchase.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            amount: { $sum: "$totalCost" },
          },
        },
      ]),
      Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: null,
            activeProducts: { $sum: 1 },
            totalUnitsInStock: { $sum: "$stockQuantity" },
            inventoryCostValue: {
              $sum: { $multiply: ["$costPrice", "$stockQuantity"] },
            },
            inventoryRetailValue: {
              $sum: { $multiply: ["$sellingPrice", "$stockQuantity"] },
            },
            lowStockCount: {
              $sum: {
                $cond: [
                  { $lte: ["$stockQuantity", "$lowStockThreshold"] },
                  1,
                  0,
                ],
              },
            },
            outOfStockCount: {
              $sum: {
                $cond: [{ $eq: ["$stockQuantity", 0] }, 1, 0],
              },
            },
          },
        },
      ]),
      Sale.aggregate([
        { $match: { status: "completed" } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.product",
            name: { $first: "$items.name" },
            sku: { $first: "$items.sku" },
            unitsSold: { $sum: "$items.quantity" },
            revenueGenerated: { $sum: "$items.lineTotal" },
          },
        },
        { $sort: { unitsSold: -1, revenueGenerated: -1 } },
        { $limit: 5 },
      ]),
      Sale.find()
        .select(
          "invoiceNumber customerName grandTotal paymentMethod status createdAt",
        )
        .populate("soldBy", "name role")
        .sort({ createdAt: -1 })
        .limit(5),
      User.countDocuments({ isActive: true }),
    ]);

    const completedSales = salesSummaryAgg.find(
      (s) => s._id === "completed",
    ) || {
      count: 0,
      amount: 0,
      taxCollected: 0,
      discountsGiven: 0,
    };
    const refundedSales = salesSummaryAgg.find((s) => s._id === "refunded") || {
      count: 0,
      amount: 0,
    };

    const receivedPurchases = purchaseSummaryAgg.find(
      (p) => p._id === "received",
    ) || {
      count: 0,
      amount: 0,
    };
    const cancelledPurchases = purchaseSummaryAgg.find(
      (p) => p._id === "cancelled",
    ) || {
      count: 0,
      amount: 0,
    };

    const inventory = inventorySummaryAgg[0] || {
      activeProducts: 0,
      totalUnitsInStock: 0,
      inventoryCostValue: 0,
      inventoryRetailValue: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
    };

    res.status(200).json({
      kpis: {
        totalRevenue: completedSales.amount,
        completedOrders: completedSales.count,
        refundedOrders: refundedSales.count,
        refundedAmount: refundedSales.amount,
        taxCollected: completedSales.taxCollected,
        discountsGiven: completedSales.discountsGiven,
        totalPurchaseSpend: receivedPurchases.amount,
        receivedPurchasesCount: receivedPurchases.count,
        cancelledPurchasesCount: cancelledPurchases.count,
        netOperatingCashflow: completedSales.amount - receivedPurchases.amount,
        activeUsers: activeUsersCount,
      },
      inventory: {
        activeProducts: inventory.activeProducts,
        totalUnitsInStock: inventory.totalUnitsInStock,
        inventoryCostValue: inventory.inventoryCostValue,
        inventoryRetailValue: inventory.inventoryRetailValue,
        lowStockCount: inventory.lowStockCount,
        outOfStockCount: inventory.outOfStockCount,
      },
      topProducts: topProductsAgg,
      recentSales,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get sales trends, payment method split, and seller performance
// @route   GET /api/reports/sales
// @access  Private (admin, auditor)
const getSalesAnalytics = async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 365);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const [dailyTrend, paymentBreakdown, sellerPerformance] = await Promise.all(
      [
        Sale.aggregate([
          {
            $match: {
              status: "completed",
              createdAt: { $gte: startDate },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
              },
              orders: { $sum: 1 },
              revenue: { $sum: "$grandTotal" },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        Sale.aggregate([
          {
            $match: {
              status: "completed",
              createdAt: { $gte: startDate },
            },
          },
          {
            $group: {
              _id: "$paymentMethod",
              orders: { $sum: 1 },
              revenue: { $sum: "$grandTotal" },
            },
          },
          { $sort: { revenue: -1 } },
        ]),
        Sale.aggregate([
          {
            $match: {
              status: "completed",
              createdAt: { $gte: startDate },
            },
          },
          {
            $group: {
              _id: "$soldBy",
              orders: { $sum: 1 },
              revenue: { $sum: "$grandTotal" },
            },
          },
          {
            $lookup: {
              from: "users",
              localField: "_id",
              foreignField: "_id",
              as: "seller",
            },
          },
          { $unwind: "$seller" },
          {
            $project: {
              _id: 1,
              name: "$seller.name",
              email: "$seller.email",
              orders: 1,
              revenue: 1,
            },
          },
          { $sort: { revenue: -1 } },
        ]),
      ],
    );

    res.status(200).json({
      periodDays: days,
      dailyTrend,
      paymentBreakdown,
      sellerPerformance,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get category breakdown and low-stock alert items
// @route   GET /api/reports/inventory
// @access  Private (admin, purchaser, auditor)
const getInventoryHealth = async (req, res) => {
  try {
    const [categoryBreakdown, lowStockProducts] = await Promise.all([
      Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: "$category",
            productCount: { $sum: 1 },
            totalUnits: { $sum: "$stockQuantity" },
            costValue: {
              $sum: { $multiply: ["$costPrice", "$stockQuantity"] },
            },
            retailValue: {
              $sum: { $multiply: ["$sellingPrice", "$stockQuantity"] },
            },
          },
        },
        { $sort: { retailValue: -1 } },
      ]),
      Product.find({
        isActive: true,
        $expr: { $lte: ["$stockQuantity", "$lowStockThreshold"] },
      })
        .select(
          "name sku category stockQuantity lowStockThreshold costPrice sellingPrice",
        )
        .sort({ stockQuantity: 1 }),
    ]);

    res.status(200).json({
      categoryBreakdown,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = {
  getDashboardOverview,
  getSalesAnalytics,
  getInventoryHealth,
};
