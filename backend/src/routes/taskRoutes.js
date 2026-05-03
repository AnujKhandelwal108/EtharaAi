const express = require("express");
const {
  createTask,
  getTasks,
  updateTask,
  deleteTask,
  taskValidators,
  updateTaskValidators,
  taskFilterValidators,
} = require("../controllers/taskController");
const protect = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const validateRequest = require("../middleware/validateRequest");

const router = express.Router();

router.use(protect);
router.get("/", taskFilterValidators, validateRequest, getTasks);
router.post("/", authorize("Admin"), taskValidators, validateRequest, createTask);
router.patch("/:taskId", updateTaskValidators, validateRequest, updateTask);
router.delete("/:taskId", authorize("Admin"), deleteTask);

module.exports = router;
