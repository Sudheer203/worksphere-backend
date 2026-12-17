const express = require("express");

const router = express.Router();

// Member Task Controllers
const {
    getMyTasks,
    updateMyTaskProgress,
    submitTaskForApproval
} = require("../controllers/memberTaskController");

// Authentication Middleware
const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All routes require Employee or Intern authentication
router.use(protect, authorizeRoles("employee", "intern"));

// ===================================
// GET MY ASSIGNED TASKS
// ===================================
router.get("/my-tasks", getMyTasks);

// ===================================
// UPDATE MY TASK PROGRESS
// ===================================
router.patch("/:id/progress", updateMyTaskProgress);

// ===================================
// SUBMIT TASK FOR ADMIN APPROVAL
// ===================================
router.post("/:id/submit", submitTaskForApproval);

module.exports = router;