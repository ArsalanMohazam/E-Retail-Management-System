const express = require("express");
const router = express.Router();
const {
  getUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
} = require("../controllers/userController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.use(protect, authorizeRoles("admin"));

router.get("/", getUsers);
router.get("/:id", getUserById);
router.patch("/:id/role", updateUserRole);
router.patch("/:id/status", updateUserStatus);

module.exports = router;
