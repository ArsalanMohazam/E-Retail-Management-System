const express = require("express");
const router = express.Router();
const {
  createSale,
  getSales,
  getSaleById,
  refundSale,
} = require("../controllers/saleController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.use(protect);

router.get("/", authorizeRoles("admin", "seller", "auditor"), getSales);
router.get("/:id", authorizeRoles("admin", "seller", "auditor"), getSaleById);
router.post("/", authorizeRoles("admin", "seller"), createSale);
router.patch("/:id/refund", authorizeRoles("admin"), refundSale);

module.exports = router;
