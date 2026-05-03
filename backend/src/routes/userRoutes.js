const express = require("express");
const {
  getUsers,
  updateUserRole,
  deleteUser,
  updateUserRoleValidators,
} = require("../controllers/userController");
const protect = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const validateRequest = require("../middleware/validateRequest");

const router = express.Router();

router.get("/", protect, getUsers);
router.patch(
  "/:userId/role",
  protect,
  authorize("Admin"),
  updateUserRoleValidators,
  validateRequest,
  updateUserRole
);
router.delete("/:userId", protect, authorize("Admin"), deleteUser);

module.exports = router;
