const Task = require("../models/Task");
const Notification = require("../models/Notification");
const User = require("../models/User");

// ===================================
// GET MY ASSIGNED TASKS
// EMPLOYEE / INTERN
// ===================================
const getMyTasks = async (req, res) => {
    try {
        const tasks = await Task.find({
            "assignments.user": req.user.id
        })
            .populate("createdBy", "name email")
            .populate("assignments.user", "name email role")
            .sort({ createdAt: -1 });

        const myTasks = tasks.map((task) => {
            const myAssignment = task.assignments.find(
                (assignment) =>
                    assignment.user &&
                    assignment.user._id.toString() === req.user.id
            );

            if (!myAssignment) return null;

            return {
                taskId: task._id,
                title: task.title,
                description: task.description,
                assignedBy: task.createdBy,
                assignmentType: task.assignmentType,
                priority: task.priority,
                startDate: task.startDate,
                deadline: task.deadline,
                myProgress: myAssignment.progress,
                myStatus: myAssignment.status,
                workDescription: myAssignment.workDescription,
                completionNote: myAssignment.completionNote,
                approvalStatus: myAssignment.approvalStatus,
                adminReviewNote: myAssignment.adminReviewNote,
                submittedAt: myAssignment.submittedAt,
                reviewedAt: myAssignment.reviewedAt,
                overallProgress: task.overallProgress
            };
        }).filter(Boolean);

        res.status(200).json({
            success: true,
            totalTasks: myTasks.length,
            tasks: myTasks
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch assigned tasks.",
            error: error.message
        });
    }
};


// ===================================
// UPDATE MY TASK PROGRESS
// EMPLOYEE / INTERN
// ===================================
const updateMyTaskProgress = async (req, res) => {
    try {
        const { progress, workDescription } = req.body;

        if (
            progress === undefined ||
            typeof progress !== "number" ||
            !Number.isFinite(progress) ||
            progress < 0 ||
            progress > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Progress must be a number between 0 and 100."
            });
        }

        if (
            workDescription !== undefined &&
            typeof workDescription !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Work description must be text."
            });
        }

        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found."
            });
        }

        const myAssignment = task.assignments.find(
            (assignment) =>
                assignment.user.toString() === req.user.id
        );

        if (!myAssignment) {
            return res.status(403).json({
                success: false,
                message: "You are not assigned to this task."
            });
        }

        if (
            myAssignment.approvalStatus === "approved" ||
            myAssignment.approvalStatus === "pending-review"
        ) {
            return res.status(400).json({
                success: false,
                message: "You cannot update progress while the task is awaiting or has received approval."
            });
        }

        // Update progress
        myAssignment.progress = progress;

        myAssignment.status =
            progress === 100
                ? "completed"
                : progress > 0
                    ? "in-progress"
                    : "pending";

        if (workDescription !== undefined) {
            myAssignment.workDescription = workDescription;
        }

        myAssignment.updatedAt = new Date();

        // Reset previous rejection when work is updated
        if (myAssignment.approvalStatus === "rejected") {
            myAssignment.approvalStatus = "not-submitted";
            myAssignment.completionNote = "";
            myAssignment.submittedAt = null;
            myAssignment.adminReviewNote = "";
            myAssignment.reviewedBy = null;
            myAssignment.reviewedAt = null;
        }

        // Calculate overall progress
        const totalProgress = task.assignments.reduce(
            (sum, assignment) => sum + assignment.progress,
            0
        );

        task.overallProgress = Math.round(
            totalProgress / task.assignments.length
        );

        // Overall task is completed only after all approvals
        const allApproved = task.assignments.every(
            (assignment) =>
                assignment.approvalStatus === "approved"
        );

        task.status = allApproved
            ? "completed"
            : task.overallProgress > 0
                ? "in-progress"
                : "pending";

        await task.save();

        // Notify active Admins
        let adminNotificationsSent = true;

        try {
            const admins = await User.find({
                role: "admin",
                isActive: true
            }).select("_id");

            const notifications = admins.map((admin) => ({
                recipient: admin._id,
                title: "Task Progress Updated",
                message: `${req.user.role} updated progress on task: ${task.title}. Progress: ${myAssignment.progress}%. Work: ${myAssignment.workDescription || "No description provided."}`,
                type: "task-updated",
                relatedTask: task._id
            }));

            if (notifications.length > 0) {
                await Notification.insertMany(notifications);
            }

        } catch (notificationError) {
            adminNotificationsSent = false;
            console.error(
                "Admin notification failed:",
                notificationError.message
            );
        }

        res.status(200).json({
            success: true,
            message: "Task progress updated successfully.",
            adminNotificationsSent,
            myProgress: myAssignment.progress,
            myStatus: myAssignment.status,
            approvalStatus: myAssignment.approvalStatus,
            overallProgress: task.overallProgress,
            overallStatus: task.status
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update task progress.",
            error: error.message
        });
    }
};


// ===================================
// SUBMIT TASK FOR ADMIN APPROVAL
// EMPLOYEE / INTERN
// ===================================
const submitTaskForApproval = async (req, res) => {
    try {
        const { completionNote } = req.body;

        if (
            !completionNote ||
            typeof completionNote !== "string" ||
            !completionNote.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a completion note."
            });
        }

        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found."
            });
        }

        const myAssignment = task.assignments.find(
            (assignment) =>
                assignment.user.toString() === req.user.id
        );

        if (!myAssignment) {
            return res.status(403).json({
                success: false,
                message: "You are not assigned to this task."
            });
        }

        if (myAssignment.progress < 100) {
            return res.status(400).json({
                success: false,
                message: "You must complete 100% of the task before submitting for approval."
            });
        }

        if (myAssignment.approvalStatus === "pending-review") {
            return res.status(400).json({
                success: false,
                message: "This task is already waiting for Admin approval."
            });
        }

        if (myAssignment.approvalStatus === "approved") {
            return res.status(400).json({
                success: false,
                message: "This task has already been approved."
            });
        }

        // Submit for review
        myAssignment.completionNote = completionNote.trim();
        myAssignment.approvalStatus = "pending-review";
        myAssignment.submittedAt = new Date();
        myAssignment.adminReviewNote = "";
        myAssignment.reviewedBy = null;
        myAssignment.reviewedAt = null;
        myAssignment.updatedAt = new Date();

        // Do not mark task completed before Admin approval
        task.status = "in-progress";

        await task.save();

        // Notify all active Admins
        let adminNotificationsSent = true;
        let notificationCount = 0;

        try {
            const admins = await User.find({
                role: "admin",
                isActive: true
            }).select("_id");

            const notifications = admins.map((admin) => ({
                recipient: admin._id,
                title: "Task Submitted for Approval",
                message: `${req.user.role} submitted "${task.title}" for approval. Completion note: ${completionNote.trim()}`,
                type: "task-updated",
                relatedTask: task._id
            }));

            if (notifications.length > 0) {
                await Notification.insertMany(notifications);
                notificationCount = notifications.length;
            }

        } catch (notificationError) {
            adminNotificationsSent = false;

            console.error(
                "Approval notification failed:",
                notificationError.message
            );
        }

        res.status(200).json({
            success: true,
            message: "Task submitted successfully for Admin approval.",
            adminNotificationsSent,
            notificationCount,
            taskId: task._id,
            taskTitle: task.title,
            progress: myAssignment.progress,
            approvalStatus: myAssignment.approvalStatus,
            completionNote: myAssignment.completionNote,
            submittedAt: myAssignment.submittedAt
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to submit task for approval.",
            error: error.message
        });
    }
};


// ===================================
// EXPORT CONTROLLERS
// ===================================
module.exports = {
    getMyTasks,
    updateMyTaskProgress,
    submitTaskForApproval
};