const express = require("express");

const router = express.Router();

// Admin Task Controllers
const {
    createTask,
    getAllTasks,
    getTaskById,
    updateTask
} = require("../controllers/taskController");

// Deadline Reminder
const {
    checkTaskDeadlines
} = require("../jobs/deadlineReminder");

// Authentication Middleware
const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All routes require Admin authentication
router.use(protect, authorizeRoles("admin"));

// ===================================
// CREATE AND ASSIGN TASK
// ===================================
router.post("/", createTask);

// ===================================
// GET ALL TASKS
// ===================================
router.get("/", getAllTasks);

// ===================================
// MANUAL DEADLINE REMINDER CHECK
// ===================================
router.post("/deadline-reminders/check", async (req, res) => {
    try {
        const notificationsSent = await checkTaskDeadlines();

        return res.status(200).json({
            success: true,
            message: "Deadline reminder check completed successfully.",
            notificationsSent
        });

    } catch (error) {
        console.error("Deadline reminder check error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Deadline reminder check failed."
        });
    }
});

// ===================================
// UPDATE TASK
// ===================================
router.patch("/:id", updateTask);

// ===================================
// GET SINGLE TASK
// ===================================
router.get("/:id", getTaskById);

module.exports = router;