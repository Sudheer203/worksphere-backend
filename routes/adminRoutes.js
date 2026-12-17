const express = require("express");

const router = express.Router();

// Admin Controllers
const {
    getEmployees,
    getInterns,
    createTeamMember,
    updateMemberStatus
} = require("../controllers/adminController");

// Task Approval Controllers
const {
    getPendingApprovals,
    approveTask,
    rejectTask
} = require("../controllers/taskApprovalController");

// Authentication Middleware
const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All routes require Admin authentication
router.use(protect, authorizeRoles("admin"));


// ===================================
// EMPLOYEE MANAGEMENT
// ===================================

router.get("/employees", getEmployees);

router.get("/interns", getInterns);

router.post("/members", createTeamMember);

router.patch("/members/:id/status", updateMemberStatus);


// ===================================
// TASK APPROVAL MANAGEMENT
// ===================================

// Get pending approvals
router.get("/approvals/pending", getPendingApprovals);

// Approve individual member's task
router.patch(
    "/approvals/:taskId/:userId/approve",
    approveTask
);

// Reject individual member's task
router.patch(
    "/approvals/:taskId/:userId/reject",
    rejectTask
);


module.exports = router;