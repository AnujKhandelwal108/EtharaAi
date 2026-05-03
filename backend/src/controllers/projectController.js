const { body } = require("express-validator");
const Project = require("../models/Project");
const User = require("../models/User");
const Task = require("../models/Task");

const createProjectValidators = [
  body("name").trim().notEmpty().withMessage("Project name is required"),
];

const updateMembersValidators = [
  body("userIds").isArray({ min: 0 }).withMessage("userIds must be an array"),
];

const createProject = async (req, res, next) => {
  try {
    const { name, description = "" } = req.body;

    const project = await Project.create({
      name,
      description,
      admin: req.user._id,
      members: [req.user._id],
    });

    await User.findByIdAndUpdate(req.user._id, { $addToSet: { projects: project._id } });

    return res.status(201).json(project);
  } catch (error) {
    return next(error);
  }
};

const getProjects = async (req, res, next) => {
  try {
    const query = req.user.role === "Admin" ? {} : { members: req.user._id };

    const projects = await Project.find(query)
      .populate("admin", "name email")
      .populate("members", "name email role")
      .sort({ createdAt: -1 });

    return res.status(200).json(projects);
  } catch (error) {
    return next(error);
  }
};

const addMembers = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { userIds } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404);
      throw new Error("Project not found");
    }

    const membersToAdd = Array.isArray(userIds) ? userIds : [];
    const foundUsers = await User.find({ _id: { $in: membersToAdd } }).select("_id role");
    if (foundUsers.length !== membersToAdd.length) {
      return res.status(400).json({ message: "One or more selected users do not exist" });
    }

    const validUsers = foundUsers.every(
      (u) => u.role === "Member" || String(u._id) === String(project.admin)
    );
    if (!validUsers) {
      return res.status(400).json({
        message: "Only Member users can be added to project members",
      });
    }

    // Keep project owner always present in members.
    project.members = [...new Set([String(project.admin), ...project.members.map((m) => String(m)), ...membersToAdd])];
    await project.save();

    await User.updateMany({ _id: { $in: userIds } }, { $addToSet: { projects: project._id } });

    const updated = await Project.findById(projectId)
      .populate("admin", "name email")
      .populate("members", "name email role");

    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
};

const removeMember = async (req, res, next) => {
  try {
    const { projectId, memberId } = req.params;

    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404);
      throw new Error("Project not found");
    }

    if (String(project.admin) === String(memberId)) {
      return res.status(400).json({ message: "Project admin cannot be removed from members" });
    }

    const assignedCount = await Task.countDocuments({ project: project._id, assignedTo: memberId });
    if (assignedCount > 0) {
      return res.status(400).json({
        message: "Member has assigned tasks in this project. Reassign or delete tasks first.",
      });
    }

    project.members = project.members.filter((id) => String(id) !== memberId);
    await project.save();

    await User.findByIdAndUpdate(memberId, { $pull: { projects: project._id } });

    return res.status(200).json({ message: "Member removed" });
  } catch (error) {
    return next(error);
  }
};

const deleteProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;

    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404);
      throw new Error("Project not found");
    }

    await User.updateMany({ projects: project._id }, { $pull: { projects: project._id } });
    await Task.deleteMany({ project: project._id });
    await project.deleteOne();

    return res.status(200).json({ message: "Project deleted" });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createProject,
  getProjects,
  addMembers,
  removeMember,
  deleteProject,
  createProjectValidators,
  updateMembersValidators,
};
