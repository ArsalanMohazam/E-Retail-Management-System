const mongoose = require("mongoose");
const User = require("../models/User");

const ALLOWED_ROLES = ["admin", "purchaser", "seller", "auditor"];

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// @desc    Get all users (supports role filter and search)
// @route   GET /api/users
// @access  Private (admin only)
const getUsers = async (req, res) => {
  try {
    const { role, search, isActive } = req.query;
    const filter = {};

    if (role && role !== "all") {
      if (!ALLOWED_ROLES.includes(role)) {
        return res.status(400).json({ message: "Invalid role filter" });
      }
      filter.role = role;
    }

    if (isActive === "true" || isActive === "false") {
      filter.isActive = isActive === "true";
    }

    if (search && search.trim() !== "") {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const users = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: users.length,
      users,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get single user by ID
// @route   GET /api/users/:id
// @access  Private (admin only)
const getUserById = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID format" });
    }

    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ user });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Update a user's RBAC role
// @route   PATCH /api/users/:id/role
// @access  Private (admin only)
const updateUserRole = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID format" });
    }

    const { role } = req.body;
    if (!role || !ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({
        message: `Invalid role. Allowed roles: ${ALLOWED_ROLES.join(", ")}`,
      });
    }

    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user._id.toString() === req.user._id.toString() && role !== "admin") {
      return res.status(400).json({
        message: "Admins cannot remove their own admin role",
      });
    }

    user.role = role;
    await user.save();

    res.status(200).json({
      message: "User role updated successfully",
      user,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Activate or deactivate a user account
// @route   PATCH /api/users/:id/status
// @access  Private (admin only)
const updateUserStatus = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID format" });
    }

    const { isActive } = req.body;
    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "isActive must be a boolean (true or false)",
      });
    }

    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user._id.toString() === req.user._id.toString() && !isActive) {
      return res.status(400).json({
        message: "Admins cannot deactivate their own account",
      });
    }

    user.isActive = isActive;
    await user.save();

    res.status(200).json({
      message: `User account ${isActive ? "activated" : "deactivated"} successfully`,
      user,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = {
  getUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
};
