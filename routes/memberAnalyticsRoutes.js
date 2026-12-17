const express = require("express");

const router = express.Router();

const {
    getMemberPerformance
} = require("../controllers/memberAnalyticsController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Only Admin can view member performance
router.use(protect, authorizeRoles("admin"));

// Get individual employee/intern performance
router.get("/:memberId", getMemberPerformance);

module.exports = router;