const Task = require("../models/Task");
const User = require("../models/User");
const Notification = require("../models/Notification");

// ===================================
// CREATE AND ASSIGN TASK
// ADMIN
// ===================================
const createTask = async (req, res) => {
    try {
        const {
            title,
            description,
            assignmentType,
            assignedUsers,
            priority,
            startDate,
            deadline
        } = req.body;

        if (!title || !description || !assignmentType ||
            !Array.isArray(assignedUsers) || !deadline) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required task details."
            });
        }

        if (!["individual", "group"].includes(assignmentType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment type."
            });
        }

        if (
            assignedUsers.length === 0 ||
            new Set(assignedUsers.map(String)).size !== assignedUsers.length
        ) {
            return res.status(400).json({
                success: false,
                message: "Select unique team members."
            });
        }

        if (assignmentType === "individual" && assignedUsers.length !== 1) {
            return res.status(400).json({
                success: false,
                message: "Individual tasks must have exactly one assigned member."
            });
        }

        const taskStartDate = startDate
            ? new Date(startDate)
            : new Date();

        const taskDeadline = new Date(deadline);

        if (
            Number.isNaN(taskStartDate.getTime()) ||
            Number.isNaN(taskDeadline.getTime())
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid task dates."
            });
        }

        if (taskDeadline < taskStartDate) {
            return res.status(400).json({
                success: false,
                message: "Deadline cannot be before the start date."
            });
        }

        const users = await User.find({
            _id: { $in: assignedUsers },
            role: { $in: ["employee", "intern"] },
            isActive: true
        }).select("_id");

        if (users.length !== assignedUsers.length) {
            return res.status(400).json({
                success: false,
                message: "One or more assigned users are invalid or inactive."
            });
        }

        const task = await Task.create({
            title: title.trim(),
            description,
            createdBy: req.user.id,
            assignmentType,
            assignments: assignedUsers.map((userId) => ({
                user: userId
            })),
            priority: priority || "medium",
            startDate: taskStartDate,
            deadline: taskDeadline
        });

        // Notify assigned members
        const notifications = assignedUsers.map((userId) => ({
            recipient: userId,
            title: "New Task Assigned",
            message: `You have been assigned a new task: ${title}`,
            type: "task-assigned",
            relatedTask: task._id
        }));

        await Notification.insertMany(notifications);

        return res.status(201).json({
            success: true,
            message: "Task created and assigned successfully.",
            task
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to create task.",
            error: error.message
        });
    }
};


// ===================================
// GET ALL TASKS
// ADMIN
// ===================================
const getAllTasks = async (req, res) => {
    try {
        const tasks = await Task.find()
            .populate("createdBy", "name email role")
            .populate("assignments.user", "name email role")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            totalTasks: tasks.length,
            tasks
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch tasks.",
            error: error.message
        });
    }
};


// ===================================
// GET SINGLE TASK
// ADMIN
// ===================================
const getTaskById = async (req, res) => {
    try {
        const task = await Task.findById(req.params.id)
            .populate("createdBy", "name email role")
            .populate("assignments.user", "name email role")
            .populate("assignments.reviewedBy", "name email");

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found."
            });
        }

        return res.status(200).json({
            success: true,
            task
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch task.",
            error: error.message
        });
    }
};


// ===================================
// UPDATE TASK
// ADMIN
// ===================================
const updateTask = async (req, res) => {
    try {
        const {
            title,
            description,
            priority,
            startDate,
            deadline
        } = req.body;

        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found."
            });
        }

        if (title !== undefined) {
            if (typeof title !== "string" || !title.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Task title cannot be empty."
                });
            }
            task.title = title.trim();
        }

        if (description !== undefined) {
            task.description = description;
        }

        if (priority !== undefined) {
            if (!["low", "medium", "high"].includes(priority)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid task priority."
                });
            }
            task.priority = priority;
        }

        if (startDate !== undefined) {
            task.startDate = new Date(startDate);
        }

        if (deadline !== undefined) {
            task.deadline = new Date(deadline);
        }

        if (
            Number.isNaN(task.startDate.getTime()) ||
            Number.isNaN(task.deadline.getTime())
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid task dates."
            });
        }

        if (task.deadline < task.startDate) {
            return res.status(400).json({
                success: false,
                message: "Deadline cannot be before the start date."
            });
        }

        await task.save();

        return res.status(200).json({
            success: true,
            message: "Task updated successfully.",
            task
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to update task.",
            error: error.message
        });
    }
};


// ===================================
// EXPORT CONTROLLERS
// ===================================
module.exports = {
    createTask,
    getAllTasks,
    getTaskById,
    updateTask
};