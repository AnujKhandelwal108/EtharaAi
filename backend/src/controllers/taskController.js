const { body, query } = require("express-validator");
const Task = require("../models/Task");
const Project = require("../models/Project");
const User = require("../models/User");

const taskValidators = [
  body("title").trim().notEmpty().withMessage("Task title is required"),
  body("assignedTo").notEmpty().withMessage("assignedTo is required"),
  body("project").notEmpty().withMessage("project is required"),
  body("dueDate").optional().isISO8601().withMessage("dueDate must be a valid date"),
  body("status").optional().isIn(["Todo", "In Progress", "Done"]),
  body("priority").optional().isIn(["Low", "Medium", "High"]),
];

const updateTaskValidators = [
  body("dueDate").optional().isISO8601().withMessage("dueDate must be a valid date"),
  body("status").optional().isIn(["Todo", "In Progress", "Done"]),
  body("priority").optional().isIn(["Low", "Medium", "High"]),
];

const taskFilterValidators = [
  query("status").optional().isIn(["Todo", "In Progress", "Done"]),
  query("assignedTo").optional().isString(),
  query("project").optional().isString(),
];

const createTask = async (req, res, next) => {
  try {
    const { title, description = "", dueDate, priority = "Medium", status = "Todo", assignedTo, project } = req.body;

    const projectDoc = await Project.findById(project);
    if (!projectDoc) {
      res.status(404);
      throw new Error("Project not found");
    }

    const assignee = await User.findById(assignedTo).select("_id role");
    if (!assignee) {
      return res.status(400).json({ message: "Assigned user does not exist" });
    }

    const isMemberInProject = projectDoc.members.some((memberId) => String(memberId) === String(assignedTo));
    if (!isMemberInProject) {
      return res.status(400).json({ message: "Assigned user must be a member of the selected project" });
    }

    const task = await Task.create({
      title,
      description,
      dueDate,
      priority,
      status,
      assignedTo,
      project,
      createdBy: req.user._id,
    });

    projectDoc.tasks.push(task._id);
    await projectDoc.save();

    const populated = await Task.findById(task._id)
      .populate("assignedTo", "name email")
      .populate("project", "name");

    return res.status(201).json(populated);
  } catch (error) {
    return next(error);
  }
};

const getTasks = async (req, res, next) => {
  try {
    const { status, assignedTo, project } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (assignedTo) filter.assignedTo = assignedTo;
    if (project) filter.project = project;

    if (req.user.role !== "Admin") {
      filter.assignedTo = req.user._id;
    }

    const tasks = await Task.find(filter)
      .populate("assignedTo", "name email")
      .populate("project", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json(tasks);
  } catch (error) {
    return next(error);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;

    const task = await Task.findById(taskId);
    if (!task) {
      res.status(404);
      throw new Error("Task not found");
    }

    if (req.user.role !== "Admin" && String(task.assignedTo) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only update your assigned tasks" });
    }

    const updates = { ...req.body };
    if (req.user.role !== "Admin") {
      const allowed = ["status"];
      Object.keys(updates).forEach((key) => {
        if (!allowed.includes(key)) delete updates[key];
      });
    }

    if (req.user.role === "Admin" && updates.assignedTo) {
      const taskProject = await Project.findById(task.project).select("members");
      const isMemberInProject = taskProject.members.some(
        (memberId) => String(memberId) === String(updates.assignedTo)
      );
      if (!isMemberInProject) {
        return res.status(400).json({ message: "Assignee must be a member of the task project" });
      }
    }

    const updated = await Task.findByIdAndUpdate(taskId, updates, { new: true })
      .populate("assignedTo", "name email")
      .populate("project", "name");

    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;

    const task = await Task.findById(taskId);
    if (!task) {
      res.status(404);
      throw new Error("Task not found");
    }

    await Project.findByIdAndUpdate(task.project, { $pull: { tasks: task._id } });
    await task.deleteOne();

    return res.status(200).json({ message: "Task deleted" });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createTask,
  getTasks,
  updateTask,
  deleteTask,
  taskValidators,
  updateTaskValidators,
  taskFilterValidators,
};
