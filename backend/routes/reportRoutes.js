const express = require("express");
const router = express.Router();
const {
  getDashboardOverview,
  getSalesAnalytics,
  getInventoryHealth,
} = require("../controllers/reportController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.use(protect);

router.get(
  "/overview",
  authorizeRoles("admin", "auditor"),
  getDashboardOverview,
);
router.get("/sales", authorizeRoles("admin", "auditor"), getSalesAnalytics);
router.get(
  "/inventory",
  authorizeRoles("admin", "purchaser", "auditor"),
  getInventoryHealth,
);

module.exports = router;
