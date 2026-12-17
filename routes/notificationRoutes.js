const express = require("express");

const router = express.Router();

const {
    getMyNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    sendNotification
} = require("../controllers/notificationController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");


// ===================================
// ADMIN NOTIFICATION ROUTES
// ===================================

// Admin views their own notifications
router.get(
    "/admin",
    protect,
    authorizeRoles("admin"),
    getMyNotifications
);


// ===================================
// EMPLOYEE / INTERN NOTIFICATION ROUTES
// ===================================

router.get(
    "/my-notifications",
    protect,
    authorizeRoles("employee", "intern"),
    getMyNotifications
);

router.patch(
    "/:id/read",
    protect,
    authorizeRoles("admin", "employee", "intern"),
    markNotificationAsRead
);

router.patch(
    "/read-all",
    protect,
    authorizeRoles("admin", "employee", "intern"),
    markAllNotificationsAsRead
);


// ===================================
// ADMIN SENDS NOTIFICATION
// ===================================

router.post(
    "/send",
    protect,
    authorizeRoles("admin"),
    sendNotification
);


module.exports = router;