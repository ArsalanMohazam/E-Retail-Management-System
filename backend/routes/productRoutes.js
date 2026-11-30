const express = require("express");
const router = express.Router();
const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  adjustStock,
  deleteProduct,
} = require("../controllers/productController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.use(protect);

router
  .route("/")
  .get(getProducts)
  .post(authorizeRoles("admin", "purchaser"), createProduct);

router
  .route("/:id")
  .get(getProductById)
  .put(authorizeRoles("admin", "purchaser"), updateProduct)
  .delete(authorizeRoles("admin"), deleteProduct);

router.patch("/:id/stock", authorizeRoles("admin", "purchaser"), adjustStock);

module.exports = router;
