const express = require("express");
const router = express.Router();

const {
    getTaskSubmissions,
    approveTaskSubmission,
    rejectTaskSubmission
} = require("../controllers/adminApprovalController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Admin authentication required
router.use(protect, authorizeRoles("admin"));

// Get all submissions
router.get("/", getTaskSubmissions);

// Approve submission
router.patch(
    "/:taskId/:userId/approve",
    approveTaskSubmission
);

// Reject submission
router.patch(
    "/:taskId/:userId/reject",
    rejectTaskSubmission
);
module.exports = router;
