const express = require("express");

const router = express.Router();

// Admin Controllers
const {
    getEmployees,
    getInterns,
    createTeamMember,
    updateMemberStatus
} = require("../controllers/adminController");

// Admin Settings Controllers
const {
    getAdminProfile,
    updateAdminProfile,
    changeAdminPassword
} = require("../controllers/adminSettingsController");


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
// ADMIN SETTINGS
// ===================================

router.get("/settings/profile", getAdminProfile);

router.patch("/settings/profile", updateAdminProfile);

router.patch("/settings/change-password", changeAdminPassword);

module.exports = router;