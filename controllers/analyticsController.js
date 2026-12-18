const User = require("../models/User");
const Task = require("../models/Task");

// Get Admin Dashboard Analytics
const getDashboardAnalytics = async (req, res) => {
    try {

        // 1. Get employee and intern counts
        const totalEmployees = await User.countDocuments({
            role: "employee",
            isActive: true
        });

        const totalInterns = await User.countDocuments({
            role: "intern",
            isActive: true
        });

        // 2. Get task statistics
        const totalTasks = await Task.countDocuments();

        const individualTasks = await Task.countDocuments({
            assignmentType: "individual"
        });

        const groupTasks = await Task.countDocuments({
            assignmentType: "group"
        });

        const pendingTasks = await Task.countDocuments({
            status: "pending"
        });

        const inProgressTasks = await Task.countDocuments({
            status: "in-progress"
        });

        const completedTasks = await Task.countDocuments({
            status: "completed"
        });

        // 3. Get all tasks and assignments
        const tasks = await Task.find()
            .populate("assignments.user", "name email role")
            .lean();

        let totalAssignmentProgress = 0;
        let totalAssignments = 0;

        const memberPerformance = {};

        tasks.forEach(task => {

            task.assignments.forEach(assignment => {

                if (!assignment.user) {
                    return;
                }

                const memberId = assignment.user._id.toString();

                totalAssignmentProgress += assignment.progress || 0;
                totalAssignments++;

                if (!memberPerformance[memberId]) {

                    memberPerformance[memberId] = {
                        userId: memberId,
                        name: assignment.user.name,
                        email: assignment.user.email,
                        role: assignment.user.role,
                        assignedTasks: 0,
                        completedTasks: 0,
                        progressTotal: 0,
                        averageProgress: 0
                    };
                }

                const member = memberPerformance[memberId];

                member.assignedTasks++;

                member.progressTotal += assignment.progress || 0;

                if (assignment.status === "completed") {
                    member.completedTasks++;
                }

            });

        });

        // 4. Calculate individual performance
        const individualPerformance = Object.values(
            memberPerformance
        ).map(member => {

            member.averageProgress = Math.round(
                member.progressTotal / member.assignedTasks
            );

            delete member.progressTotal;

            return member;
        });

        // 5. Calculate overall team progress
        const overallTeamProgress = totalAssignments > 0
            ? Math.round(totalAssignmentProgress / totalAssignments)
            : 0;

        // 6. Send dashboard response
        res.status(200).json({

            success: true,

            dashboard: {

                teamStatistics: {
                    totalEmployees,
                    totalInterns,
                    totalMembers: totalEmployees + totalInterns
                },

                taskStatistics: {
                    totalTasks,
                    individualTasks,
                    groupTasks,
                    pendingTasks,
                    inProgressTasks,
                    completedTasks
                },

                performance: {
                    overallTeamProgress,
                    totalAssignments,
                    individualPerformance
                }

            }

        });

    } catch (error) {

        console.error("Dashboard analytics error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch dashboard analytics."
        });

    }
};

module.exports = {
    getDashboardAnalytics
};