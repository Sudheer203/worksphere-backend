const express = require("express");

const router = express.Router();

const {
    submitDailyUpdate,
    getMyDailyUpdates,
    updateDailyUpdate
} = require("../controllers/dailyUpdateController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Only Employees and Interns can access these routes
router.use(protect, authorizeRoles("employee", "intern"));

// Submit today's work update
router.post("/", submitDailyUpdate);

// View my previous daily updates
router.get("/my-updates", getMyDailyUpdates);

// Edit my existing daily update
router.patch("/:id", updateDailyUpdate);

module.exports = router;