const express = require("express");

const router = express.Router();

const {
    getAllDailyUpdates,
    getMissingDailyUpdates
} = require("../controllers/adminDailyUpdateController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Only Admin can access these APIs
router.use(protect, authorizeRoles("admin"));

// Get all daily updates
router.get("/", getAllDailyUpdates);

// Get employees/interns who have not submitted updates
router.get("/missing", getMissingDailyUpdates);

module.exports = router;