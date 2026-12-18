const mongoose = require("mongoose");
const User = require("../models/User");
const Notification = require("../models/Notification");

// ===================================
// GET MY NOTIFICATIONS
// ADMIN / EMPLOYEE / INTERN
// ===================================
const getMyNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({
            recipient: req.user.id
        })
            .populate("relatedTask", "title priority")
            .sort({ createdAt: -1 });

        const unreadCount = await Notification.countDocuments({
            recipient: req.user.id,
            isRead: false
        });

        res.status(200).json({
            success: true,
            totalNotifications: notifications.length,
            unreadCount,
            notifications
        });

    } catch (error) {
        console.error("Fetch notifications error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch notifications."
        });
    }
};


// ===================================
// MARK ONE NOTIFICATION AS READ
// ===================================
const markNotificationAsRead = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID."
            });
        }

        const notification = await Notification.findOneAndUpdate(
            {
                _id: id,
                recipient: req.user.id
            },
            { isRead: true },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Notification marked as read.",
            notification
        });

    } catch (error) {
        console.error("Mark notification as read error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update notification."
        });
    }
};


// ===================================
// MARK ALL NOTIFICATIONS AS READ
// ===================================
const markAllNotificationsAsRead = async (req, res) => {
    try {
        const result = await Notification.updateMany(
            {
                recipient: req.user.id,
                isRead: false
            },
            { isRead: true }
        );

        res.status(200).json({
            success: true,
            message: "All notifications marked as read.",
            updatedCount: result.modifiedCount
        });

    } catch (error) {
        console.error("Mark all notifications as read error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update notifications."
        });
    }
};


// ===================================
// ADMIN SENDS NOTIFICATION
// ===================================
const sendNotification = async (req, res) => {
    try {
        const {
            recipientId,
            title,
            message,
            type,
            relatedTask
        } = req.body;

        if (!recipientId || !title || !message) {
            return res.status(400).json({
                success: false,
                message: "Recipient, title and message are required."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(recipientId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid recipient ID."
            });
        }

        const recipient = await User.findOne({
            _id: recipientId,
            role: { $in: ["employee", "intern"] },
            isActive: true
        });

        if (!recipient) {
            return res.status(404).json({
                success: false,
                message: "Active employee or intern not found."
            });
        }

        if (relatedTask &&
            !mongoose.Types.ObjectId.isValid(relatedTask)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID."
            });
        }

        const allowedTypes = [
            "task-assigned",
            "task-updated",
            "deadline-reminder",
            "daily-update-reminder",
            "general"
        ];

        if (type && !allowedTypes.includes(type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification type."
            });
        }

        const notification = await Notification.create({
            recipient: recipientId,
            title,
            message,
            type: type || "general",
            relatedTask: relatedTask || null
        });

        res.status(201).json({
            success: true,
            message: "Notification sent successfully.",
            notification
        });

    } catch (error) {
        console.error("Send notification error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to send notification."
        });
    }
};


module.exports = {
    getMyNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    sendNotification
};