const express = require("express");

const router = express.Router();

const {
    registerUser,
    loginUser
} = require("../controllers/authController");

// Register Employee or Intern
router.post("/register", registerUser);

// Login Admin, Employee or Intern
router.post("/login", loginUser);

module.exports = router;
