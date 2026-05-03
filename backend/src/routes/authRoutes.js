const express = require("express");
const { signup, login, getMe, signupValidators, loginValidators } = require("../controllers/authController");
const validateRequest = require("../middleware/validateRequest");
const protect = require("../middleware/auth");

const router = express.Router();

router.post("/signup", signupValidators, validateRequest, signup);
router.post("/login", loginValidators, validateRequest, login);
router.get("/me", protect, getMe);

module.exports = router;
