const express = require("express");

const router = express.Router();

const {
    getDashboardAnalytics
} = require("../controllers/analyticsController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Only Admin can access analytics
router.use(protect, authorizeRoles("admin"));

// Dashboard Analytics API
router.get("/dashboard", getDashboardAnalytics);

module.exports = router;