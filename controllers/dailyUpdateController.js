const DailyUpdate = require("../models/DailyUpdate");
const Task = require("../models/Task");

// ===================================
// SUBMIT DAILY WORK UPDATE
// EMPLOYEE / INTERN
// ===================================
const submitDailyUpdate = async (req, res) => {
    try {
        const {
            todayWork,
            tomorrowPlan,
            progress,
            task
        } = req.body;

        if (
            !todayWork ||
            !tomorrowPlan ||
            progress === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide today's work, tomorrow's plan and progress."
            });
        }

        if (
            typeof progress !== "number" ||
            !Number.isFinite(progress) ||
            progress < 0 ||
            progress > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Progress must be between 0 and 100."
            });
        }

        // Use the supplied date or today's UTC date
        const dateString = req.body.date ||
            new Date().toISOString().slice(0, 10);

        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
            return res.status(400).json({
                success: false,
                message: "Date must be in YYYY-MM-DD format."
            });
        }

        const date = new Date(`${dateString}T00:00:00.000Z`);

        if (
            Number.isNaN(date.getTime()) ||
            date.toISOString().slice(0, 10) !== dateString
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid date."
            });
        }

        // If a task is provided, verify the user is assigned to it
        if (task) {
            const assignedTask = await Task.findOne({
                _id: task,
                "assignments.user": req.user.id
            });

            if (!assignedTask) {
                return res.status(403).json({
                    success: false,
                    message: "You are not assigned to this task."
                });
            }
        }

        // Create or update the user's daily record
        const updateData = {
            todayWork: todayWork.trim(),
            tomorrowPlan: tomorrowPlan.trim(),
            progress,
            task: task || null
        };

        const dailyUpdate = await DailyUpdate.findOneAndUpdate(
            {
                user: req.user.id,
                date
            },
            {
                $set: updateData,
                $setOnInsert: {
                    user: req.user.id,
                    date
                }
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        );

        res.status(200).json({
            success: true,
            message: "Daily work update saved successfully.",
            dailyUpdate
        });

    } catch (error) {
        console.error("Save daily update error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to save daily update."
        });
    }
};


// ===================================
// GET MY DAILY UPDATES
// EMPLOYEE / INTERN
// ===================================
const getMyDailyUpdates = async (req, res) => {
    try {
        const updates = await DailyUpdate.find({
            user: req.user.id
        })
            .populate("task", "title priority")
            .sort({ date: -1 });

        res.status(200).json({
            success: true,
            totalUpdates: updates.length,
            updates
        });

    } catch (error) {
        console.error("Fetch daily updates error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch daily updates."
        });
    }
};


// ===================================
// EDIT MY DAILY UPDATE
// EMPLOYEE / INTERN
// ===================================
const updateDailyUpdate = async (req, res) => {
    try {
        const {
            todayWork,
            tomorrowPlan,
            progress,
            task
        } = req.body;

        const updateData = {};

        if (todayWork !== undefined) {
            if (typeof todayWork !== "string" || !todayWork.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Today's work cannot be empty."
                });
            }

            updateData.todayWork = todayWork.trim();
        }

        if (tomorrowPlan !== undefined) {
            if (
                typeof tomorrowPlan !== "string" ||
                !tomorrowPlan.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Tomorrow's plan cannot be empty."
                });
            }

            updateData.tomorrowPlan = tomorrowPlan.trim();
        }

        if (progress !== undefined) {
            if (
                typeof progress !== "number" ||
                !Number.isFinite(progress) ||
                progress < 0 ||
                progress > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Progress must be between 0 and 100."
                });
            }

            updateData.progress = progress;
        }

        if (task !== undefined) {
            if (task !== null) {
                const assignedTask = await Task.findOne({
                    _id: task,
                    "assignments.user": req.user.id
                });

                if (!assignedTask) {
                    return res.status(403).json({
                        success: false,
                        message: "You are not assigned to this task."
                    });
                }
            }

            updateData.task = task;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Provide at least one field to update."
            });
        }

        const dailyUpdate = await DailyUpdate.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.id
            },
            {
                $set: updateData
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!dailyUpdate) {
            return res.status(404).json({
                success: false,
                message: "Daily update not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Daily update edited successfully.",
            dailyUpdate
        });

    } catch (error) {
        console.error("Edit daily update error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to edit daily update."
        });
    }
};


module.exports = {
    submitDailyUpdate,
    getMyDailyUpdates,
    updateDailyUpdate
};