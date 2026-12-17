const express = require("express");

const router = express.Router();

const {
    getWorkReport
} = require("../controllers/reportController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Only Admin can access reports
router.use(protect, authorizeRoles("admin"));

// Generate work report
router.get("/work", getWorkReport);

module.exports = router;