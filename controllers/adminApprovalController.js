const Task = require("../models/Task");
const Notification = require("../models/Notification");

// ===================================
// GET ALL TASK SUBMISSIONS
// ADMIN
// ===================================
const getTaskSubmissions = async (req, res) => {
  try {
    const tasks = await Task.find({
      "assignments.approvalStatus": {
        $in: ["pending-review", "approved", "rejected"],
      },
    })
      .populate("createdBy", "name email")
      .populate("assignments.user", "name email role")
      .sort({ updatedAt: -1 });

    const submissions = [];

    tasks.forEach((task) => {
      task.assignments.forEach((assignment) => {
        if (
          assignment.user &&
          ["pending-review", "approved", "rejected"].includes(
            assignment.approvalStatus,
          )
        ) {
          submissions.push({
            taskId: task._id,
            taskTitle: task.title,
            taskDescription: task.description,
            priority: task.priority,
            deadline: task.deadline,
            overallProgress: task.overallProgress,
            member: assignment.user,
            progress: assignment.progress,
            status: assignment.status,
            workDescription: assignment.workDescription,
            completionNote: assignment.completionNote,
            approvalStatus: assignment.approvalStatus,
            submittedAt: assignment.submittedAt,
            adminReviewNote: assignment.adminReviewNote,
            reviewedAt: assignment.reviewedAt,
          });
        }
      });
    });

    const status = req.query.status;

    const filteredSubmissions = status
      ? submissions.filter((item) => item.approvalStatus === status)
      : submissions;

    return res.status(200).json({
      success: true,
      totalSubmissions: filteredSubmissions.length,
      submissions: filteredSubmissions,
    });
  } catch (error) {
    console.error("Fetch task submissions error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch task submissions.",
    });
  }
};

// ===================================
// APPROVE TASK SUBMISSION
// ADMIN
// ===================================
const approveTaskSubmission = async (req, res) => {
  try {
    const { reviewNote } = req.body;

    const task = await Task.findById(req.params.taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    const assignment = task.assignments.find(
      (item) => item.user.toString() === req.params.userId,
    );

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assigned member not found.",
      });
    }

    if (assignment.approvalStatus !== "pending-review") {
      return res.status(400).json({
        success: false,
        message: "This submission is not waiting for approval.",
      });
    }

    assignment.approvalStatus = "approved";
    assignment.adminReviewNote =
      typeof reviewNote === "string" ? reviewNote.trim() : "";
    assignment.reviewedBy = req.user.id;
    assignment.reviewedAt = new Date();
    assignment.updatedAt = new Date();

    const allApproved = task.assignments.every(
      (item) => item.approvalStatus === "approved",
    );

    task.status = allApproved ? "completed" : "in-progress";

    await task.save();

    try {
      await Notification.create({
        recipient: assignment.user,
        title: "Task Submission Approved",
        message: `Your submission for "${task.title}" has been approved.`,
        type: "task-updated",
        relatedTask: task._id,
      });
    } catch (notificationError) {
      console.error("Approval notification failed:", notificationError.message);
    }

    return res.status(200).json({
      success: true,
      message: "Task submission approved successfully.",
      approvalStatus: assignment.approvalStatus,
      taskStatus: task.status,
    });
  } catch (error) {
    console.error("Approve task submission error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to approve task submission.",
    });
  }
};

// ===================================
// REJECT TASK SUBMISSION
// ADMIN
// ===================================
const rejectTaskSubmission = async (req, res) => {
  try {
    const { reviewNote } = req.body;
    if (typeof reviewNote !== "string" || !reviewNote.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a rejection reason.",
      });
    }

    const task = await Task.findById(req.params.taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    const assignment = task.assignments.find(
      (item) => item.user.toString() === req.params.userId,
    );

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assigned member not found.",
      });
    }

    if (assignment.approvalStatus !== "pending-review") {
      return res.status(400).json({
        success: false,
        message: "This submission is not waiting for approval.",
      });
    }

    assignment.approvalStatus = "rejected";
    assignment.adminReviewNote = reviewNote.trim();
    assignment.reviewedBy = req.user.id;
    assignment.reviewedAt = new Date();
    assignment.updatedAt = new Date();

    task.status = "in-progress";

    await task.save();

    try {
      await Notification.create({
        recipient: assignment.user,
        title: "Task Submission Rejected",
        message: `Your submission for "${task.title}" was rejected. Reason: ${reviewNote.trim()}`,
        type: "task-updated",
        relatedTask: task._id,
      });
    } catch (notificationError) {
      console.error(
        "Rejection notification failed:",
        notificationError.message,
      );
    }

    return res.status(200).json({
      success: true,
      message: "Task submission rejected successfully.",
      approvalStatus: assignment.approvalStatus,
      reviewNote: assignment.adminReviewNote,
    });
  } catch (error) {
    console.error("Reject task submission error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to reject task submission.",
    });
  }
};

module.exports = {
  getTaskSubmissions,
  approveTaskSubmission,
  rejectTaskSubmission,
};
