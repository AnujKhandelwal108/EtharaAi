const { body } = require("express-validator");
const User = require("../models/User");
const Project = require("../models/Project");
const Task = require("../models/Task");

const getUsers = async (req, res, next) => {
  try {
    const query =
      req.user.role === "Admin" ? { _id: { $ne: req.user._id } } : { _id: req.user._id };
    const users = await User.find(query).select("name email role").sort({ name: 1 });
    return res.status(200).json(users);
  } catch (error) {
    return next(error);
  }
};

const updateUserRoleValidators = [
  body("role").isIn(["Member", "Admin"]).withMessage("Role must be Member or Admin"),
];

const updateUserRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    user.role = role;
    await user.save();

    return res.status(200).json({
      message: "User role updated",
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    return next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (String(req.user._id) === String(userId)) {
      return res.status(400).json({ message: "Admin cannot delete own account" });
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    const ownsProjects = await Project.countDocuments({ admin: user._id });
    if (ownsProjects > 0) {
      return res.status(400).json({
        message: "Cannot delete user who is project admin. Reassign or delete those projects first.",
      });
    }

    const userTasks = await Task.find({ assignedTo: user._id }).select("_id project");
    const taskIds = userTasks.map((t) => t._id);
    const affectedProjectIds = [...new Set(userTasks.map((t) => String(t.project)))];

    if (taskIds.length) {
      await Task.deleteMany({ _id: { $in: taskIds } });
      await Project.updateMany(
        { _id: { $in: affectedProjectIds } },
        { $pull: { tasks: { $in: taskIds } } }
      );
    }

    await Project.updateMany({ members: user._id }, { $pull: { members: user._id } });
    await user.deleteOne();

    return res.status(200).json({ message: "User deleted successfully" });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getUsers, updateUserRole, deleteUser, updateUserRoleValidators };
