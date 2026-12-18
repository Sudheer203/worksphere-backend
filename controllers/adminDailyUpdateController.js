const User = require("../models/User");
const DailyUpdate = require("../models/DailyUpdate");

// Get all employee and intern daily updates
const getAllDailyUpdates = async (req, res) => {
    try {
        const { date, userId } = req.query;

        let filter = {};

        if (date) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                return res.status(400).json({
                    success: false,
                    message: "Date must be in YYYY-MM-DD format."
                });
            }

            const startDate = new Date(`${date}T00:00:00.000Z`);
            const endDate = new Date(startDate);
            endDate.setUTCDate(endDate.getUTCDate() + 1);

            filter.date = {
                $gte: startDate,
                $lt: endDate
            };
        }

        if (userId) {
            filter.user = userId;
        }

        const updates = await DailyUpdate.find(filter)
            .populate("user", "name email role")
            .populate("task", "title priority")
            .sort({ date: -1, createdAt: -1 });

        res.status(200).json({
            success: true,
            totalUpdates: updates.length,
            updates
        });

    } catch (error) {
        console.error("Fetch admin daily updates error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch daily updates."
        });
    }
};


// Get employees and interns who have not submitted an update
const getMissingDailyUpdates = async (req, res) => {
    try {
        const date = req.query.date;

        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({
                success: false,
                message: "Please provide date in YYYY-MM-DD format."
            });
        }

        const startDate = new Date(`${date}T00:00:00.000Z`);
        const endDate = new Date(startDate);
        endDate.setUTCDate(endDate.getUTCDate() + 1);

        // Get all active employees and interns
        const members = await User.find({
            role: { $in: ["employee", "intern"] },
            isActive: true
        }).select("name email role");

        // Get members who submitted updates
        const submittedUpdates = await DailyUpdate.find({
            date: {
                $gte: startDate,
                $lt: endDate
            }
        }).select("user");

        const submittedUserIds = submittedUpdates.map(
            update => update.user.toString()
        );

        // Find members without updates
        const missingMembers = members.filter(
            member => !submittedUserIds.includes(member._id.toString())
        );

        res.status(200).json({
            success: true,
            date,
            totalMembers: members.length,
            submittedCount: members.length - missingMembers.length,
            missingCount: missingMembers.length,
            missingMembers
        });

    } catch (error) {
        console.error("Fetch missing daily updates error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch missing daily updates."
        });
    }
};


module.exports = {
    getAllDailyUpdates,
    getMissingDailyUpdates
};