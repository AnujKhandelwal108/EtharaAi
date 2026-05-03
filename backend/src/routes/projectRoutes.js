const express = require("express");
const {
  createProject,
  getProjects,
  addMembers,
  removeMember,
  deleteProject,
  createProjectValidators,
  updateMembersValidators,
} = require("../controllers/projectController");
const protect = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const validateRequest = require("../middleware/validateRequest");

const router = express.Router();

router.use(protect);
router.get("/", getProjects);
router.post("/", authorize("Admin"), createProjectValidators, validateRequest, createProject);
router.patch("/:projectId/members", authorize("Admin"), updateMembersValidators, validateRequest, addMembers);
router.delete("/:projectId/members/:memberId", authorize("Admin"), removeMember);
router.delete("/:projectId", authorize("Admin"), deleteProject);

module.exports = router;
