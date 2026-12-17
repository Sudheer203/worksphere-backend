const Task = require("../models/Task");
const Notification = require("../models/Notification");

// ===================================
// GET ALL PENDING TASK APPROVALS
// ADMIN ONLY
// ===================================
const getPendingApprovals = async (req, res) => {
    try {
        const tasks = await Task.find({
            "assignments.approvalStatus": "pending-review"
        })
            .populate("createdBy", "name email")
            .populate("assignments.user", "name email role")
            .sort({ updatedAt: -1 });

        // Return only assignments awaiting approval
        const pendingApprovals = [];

        tasks.forEach((task) => {
            task.assignments.forEach((assignment) => {
                if (assignment.approvalStatus === "pending-review") {
                    pendingApprovals.push({
                        taskId: task._id,
                        taskTitle: task.title,
                        taskDescription: task.description,
                        assignmentType: task.assignmentType,
                        assignedBy: task.createdBy,
                        assignedMember: assignment.user,
                        progress: assignment.progress,
                        workDescription: assignment.workDescription,
                        completionNote: assignment.completionNote,
                        submittedAt: assignment.submittedAt,
                        approvalStatus: assignment.approvalStatus
                    });
                }
            });
        });

        res.status(200).json({
            success: true,
            totalPendingApprovals: pendingApprovals.length,
            approvals: pendingApprovals
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch pending approvals.",
            error: error.message
        });
    }
};


// ===================================
// APPROVE TASK
// ADMIN ONLY
// ===================================
const approveTask = async (req, res) => {
    try {
        const { taskId, userId } = req.params;
        const { adminReviewNote } = req.body;

        if (
            adminReviewNote !== undefined &&
            typeof adminReviewNote !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Admin review note must be text."
            });
        }

        const task = await Task.findById(taskId);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found."
            });
        }

        const assignment = task.assignments.find(
            (item) => item.user.toString() === userId
        );

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assigned member not found in this task."
            });
        }

        if (assignment.approvalStatus !== "pending-review") {
            return res.status(400).json({
                success: false,
                message: "This task is not waiting for approval."
            });
        }

        // Approve individual assignment
        assignment.approvalStatus = "approved";
        assignment.adminReviewNote = adminReviewNote
            ? adminReviewNote.trim()
            : "Task approved successfully.";

        assignment.reviewedBy = req.user.id;
        assignment.reviewedAt = new Date();
        assignment.status = "completed";

        // Check whether every assigned member is approved
        const allApproved = task.assignments.every(
            (item) => item.approvalStatus === "approved"
        );

        // Update overall task status
        task.status = allApproved
            ? "completed"
            : "in-progress";

        // Calculate overall progress
        const totalProgress = task.assignments.reduce(
            (sum, item) => sum + item.progress,
            0
        );

        task.overallProgress = Math.round(
            totalProgress / task.assignments.length
        );

        await task.save();

        // Notify the assigned member
        let notificationSent = true;

        try {
            await Notification.create({
                recipient: assignment.user,
                title: "Task Approved",
                message: `Your completed task "${task.title}" has been approved by Admin. Review note: ${assignment.adminReviewNote}`,
                type: "task-updated",
                relatedTask: task._id
            });

        } catch (notificationError) {
            notificationSent = false;

            console.error(
                "Approval notification failed:",
                notificationError.message
            );
        }

        res.status(200).json({
            success: true,
            message: "Task approved successfully.",
            notificationSent,
            taskId: task._id,
            taskTitle: task.title,
            approvedMember: userId,
            approvalStatus: assignment.approvalStatus,
            adminReviewNote: assignment.adminReviewNote,
            overallTaskStatus: task.status,
            allMembersApproved: allApproved
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to approve task.",
            error: error.message
        });
    }
};


// ===================================
// REJECT TASK
// ADMIN ONLY
// ===================================
const rejectTask = async (req, res) => {
    try {
        const { taskId, userId } = req.params;
        const { adminReviewNote } = req.body;

        if (
            !adminReviewNote ||
            typeof adminReviewNote !== "string" ||
            !adminReviewNote.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a rejection reason."
            });
        }

        const task = await Task.findById(taskId);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found."
            });
        }

        const assignment = task.assignments.find(
            (item) => item.user.toString() === userId
        );

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assigned member not found in this task."
            });
        }

        if (assignment.approvalStatus !== "pending-review") {
            return res.status(400).json({
                success: false,
                message: "This task is not waiting for approval."
            });
        }

        // Reject individual assignment
        assignment.approvalStatus = "rejected";
        assignment.adminReviewNote = adminReviewNote.trim();
        assignment.reviewedBy = req.user.id;
        assignment.reviewedAt = new Date();

        // Allow member to work on the task again
        assignment.status = "in-progress";

        // Task cannot be completed while any assignment is rejected
        task.status = "in-progress";

        await task.save();

        // Notify the assigned member
        let notificationSent = true;

        try {
            await Notification.create({
                recipient: assignment.user,
                title: "Task Rejected - Revision Required",
                message: `Your submitted task "${task.title}" needs revision. Admin feedback: ${assignment.adminReviewNote}`,
                type: "task-updated",
                relatedTask: task._id
            });

        } catch (notificationError) {
            notificationSent = false;

            console.error(
                "Rejection notification failed:",
                notificationError.message
            );
        }

        res.status(200).json({
            success: true,
            message: "Task rejected. Member has been notified.",
            notificationSent,
            taskId: task._id,
            taskTitle: task.title,
            rejectedMember: userId,
            approvalStatus: assignment.approvalStatus,
            adminReviewNote: assignment.adminReviewNote,
            overallTaskStatus: task.status
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to reject task.",
            error: error.message
        });
    }
};


// ===================================
// EXPORT CONTROLLERS
// ===================================
module.exports = {
    getPendingApprovals,
    approveTask,
    rejectTask
};