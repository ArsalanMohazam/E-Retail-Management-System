const express = require("express");
const router = express.Router();
const {
  createPurchase,
  getPurchases,
  getPurchaseById,
  cancelPurchase,
} = require("../controllers/purchaseController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.use(protect);

router.get("/", authorizeRoles("admin", "purchaser", "auditor"), getPurchases);
router.get(
  "/:id",
  authorizeRoles("admin", "purchaser", "auditor"),
  getPurchaseById,
);
router.post("/", authorizeRoles("admin", "purchaser"), createPurchase);
router.patch("/:id/cancel", authorizeRoles("admin"), cancelPurchase);

module.exports = router;
