const mongoose = require("mongoose");

const User = require("../models/User");
const DailyUpdate = require("../models/DailyUpdate");
const Task = require("../models/Task");

// Generate Work Report
const getWorkReport = async (req, res) => {
    try {
        const { from, to, userId, role } = req.query;

        // Validate date filters
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

        if (from && !dateRegex.test(from)) {
            return res.status(400).json({
                success: false,
                message: "Invalid from date. Use YYYY-MM-DD."
            });
        }

        if (to && !dateRegex.test(to)) {
            return res.status(400).json({
                success: false,
                message: "Invalid to date. Use YYYY-MM-DD."
            });
        }

        if (from && to && from > to) {
            return res.status(400).json({
                success: false,
                message: "From date cannot be after to date."
            });
        }

        if (userId && !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID."
            });
        }

        if (role && !["employee", "intern"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role must be employee or intern."
            });
        }

        // Build daily update filter
        const filter = {};

        if (from || to) {
            filter.date = {};

            if (from) {
                filter.date.$gte = new Date(`${from}T00:00:00.000Z`);
            }

            if (to) {
                const endDate = new Date(`${to}T00:00:00.000Z`);
                endDate.setUTCDate(endDate.getUTCDate() + 1);

                filter.date.$lt = endDate;
            }
        }

        if (userId) {
            filter.user = userId;
        }

        // Get daily updates
        const updates = await DailyUpdate.find(filter)
            .populate("user", "name email role")
            .populate("task", "title priority")
            .sort({ date: -1 });

        // Apply optional role filter
        const filteredUpdates = role
            ? updates.filter(update => update.user?.role === role)
            : updates;

        // Get all active team members
        const memberFilter = {
            role: { $in: ["employee", "intern"] },
            isActive: true
        };

        if (userId) {
            memberFilter._id = userId;
        }

        if (role) {
            memberFilter.role = role;
        }

        const members = await User.find(memberFilter)
            .select("name email role");

        // Calculate report statistics
        const totalUpdates = filteredUpdates.length;

        const averageProgress = totalUpdates > 0
            ? Math.round(
                filteredUpdates.reduce(
                    (sum, update) => sum + update.progress,
                    0
                ) / totalUpdates
            )
            : 0;

        // Member-wise report
        const memberReports = members.map(member => {

            const memberUpdates = filteredUpdates.filter(
                update =>
                    update.user &&
                    update.user._id.toString() === member._id.toString()
            );

            return {
                userId: member._id,
                name: member.name,
                email: member.email,
                role: member.role,
                totalUpdates: memberUpdates.length,
                averageProgress: memberUpdates.length > 0
                    ? Math.round(
                        memberUpdates.reduce(
                            (sum, update) => sum + update.progress,
                            0
                        ) / memberUpdates.length
                    )
                    : 0
            };
        });

        // Get task statistics
        const taskStatistics = {
            totalTasks: await Task.countDocuments(),
            pendingTasks: await Task.countDocuments({
                status: "pending"
            }),
            inProgressTasks: await Task.countDocuments({
                status: "in-progress"
            }),
            completedTasks: await Task.countDocuments({
                status: "completed"
            })
        };

        res.status(200).json({
            success: true,

            report: {
                filters: {
                    from: from || null,
                    to: to || null,
                    userId: userId || null,
                    role: role || null
                },

                summary: {
                    totalMembers: members.length,
                    totalUpdates,
                    averageProgress
                },

                taskStatistics,

                memberReports,

                updates: filteredUpdates
            }
        });

    } catch (error) {
        console.error("Generate work report error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to generate work report."
        });
    }
};

module.exports = {
    getWorkReport
};