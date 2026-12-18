const mongoose = require("mongoose");

const User = require("../models/User");
const Task = require("../models/Task");
const DailyUpdate = require("../models/DailyUpdate");

// Get individual employee/intern performance
const getMemberPerformance = async (req, res) => {
    try {
        const { memberId } = req.params;

        // Validate member ID
        if (!mongoose.Types.ObjectId.isValid(memberId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid member ID."
            });
        }

        // Find employee or intern
        const member = await User.findOne({
            _id: memberId,
            role: { $in: ["employee", "intern"] }
        }).select("name email role phone isActive createdAt");

        if (!member) {
            return res.status(404).json({
                success: false,
                message: "Employee or intern not found."
            });
        }

        // Find all tasks assigned to this member
        const tasks = await Task.find({
            "assignments.user": memberId
        })
        .populate("createdBy", "name email")
        .lean();

        // Extract this member's assignment from each task
        const memberTasks = tasks.map(task => {

            const assignment = task.assignments.find(
                item => item.user.toString() === memberId
            );

            return {
                taskId: task._id,
                title: task.title,
                description: task.description,
                assignmentType: task.assignmentType,
                priority: task.priority,
                deadline: task.deadline,
                taskStatus: task.status,
                assignedBy: task.createdBy,

                progress: assignment.progress,
                assignmentStatus: assignment.status,
                workDescription: assignment.workDescription,
                lastUpdated: assignment.updatedAt
            };
        });

        // Calculate task statistics
        const assignedTasks = memberTasks.length;

        const completedTasks = memberTasks.filter(
            task => task.assignmentStatus === "completed"
        ).length;

        const pendingTasks = memberTasks.filter(
            task => task.assignmentStatus === "pending"
        ).length;

        const inProgressTasks = memberTasks.filter(
            task => task.assignmentStatus === "in-progress"
        ).length;

        // Calculate average progress
        const totalProgress = memberTasks.reduce(
            (sum, task) => sum + (task.progress || 0),
            0
        );

        const averageProgress = assignedTasks > 0
            ? Math.round(totalProgress / assignedTasks)
            : 0;

        // Get member's daily work updates
        const dailyUpdates = await DailyUpdate.find({
            user: memberId
        })
        .populate("task", "title priority")
        .sort({ date: -1 })
        .lean();

        // Send performance report
        res.status(200).json({

            success: true,

            member: {
                id: member._id,
                name: member.name,
                email: member.email,
                role: member.role,
                phone: member.phone,
                isActive: member.isActive,
                joinedAt: member.createdAt
            },

            performance: {
                assignedTasks,
                completedTasks,
                pendingTasks,
                inProgressTasks,
                averageProgress
            },

            tasks: memberTasks,

            dailyUpdates: {
                totalUpdates: dailyUpdates.length,
                updates: dailyUpdates
            }

        });

    } catch (error) {

        console.error("Member performance error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch member performance."
        });

    }
};

module.exports = {
    getMemberPerformance
};