const mongoose = require("mongoose");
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
      deadline,
    } = req.body;

    // Validate task title
    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 150
    ) {
      return res.status(400).json({
        success: false,
        message: "Task title must contain 1–150 characters.",
      });
    }

    // Validate description
    if (
      typeof description !== "string" ||
      !description.trim() ||
      description.trim().length > 5000
    ) {
      return res.status(400).json({
        success: false,
        message: "Task description must contain 1–5000 characters.",
      });
    }

    // Validate assignment type
    if (!["individual", "group"].includes(assignmentType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment type.",
      });
    }

    // Validate assigned users
    if (
      !Array.isArray(assignedUsers) ||
      assignedUsers.length === 0 ||
      assignedUsers.some(
        (id) => typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id),
      ) ||
      new Set(assignedUsers).size !== assignedUsers.length
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select valid, unique team members.",
      });
    }

    // Validate individual assignment
    if (assignmentType === "individual" && assignedUsers.length !== 1) {
      return res.status(400).json({
        success: false,
        message: "Individual tasks must have exactly one assigned member.",
      });
    }

    // Validate priority
    const taskPriority = priority || "medium";

    if (!["low", "medium", "high"].includes(taskPriority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task priority.",
      });
    }

    // Validate deadline
    if (!deadline) {
      return res.status(400).json({
        success: false,
        message: "Task deadline is required.",
      });
    }


    const taskStartDate = startDate ? new Date(startDate) : new Date();

    const taskDeadline = new Date(deadline);

    if (
      Number.isNaN(taskStartDate.getTime()) ||
      Number.isNaN(taskDeadline.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task dates.",
      });
    }

    if (taskDeadline < taskStartDate) {
      return res.status(400).json({
        success: false,
        message: "Deadline cannot be before the start date.",
      });
    }

    const users = await User.find({
      _id: { $in: assignedUsers },
      role: { $in: ["employee", "intern"] },
      isActive: true,
    }).select("_id");

    if (users.length !== assignedUsers.length) {
      return res.status(400).json({
        success: false,
        message: "One or more assigned users are invalid or inactive.",
      });
    }

    const task = await Task.create({
      title: title.trim(),
      description: description.trim(),
      createdBy: req.user.id,
      assignmentType,
      assignments: assignedUsers.map((userId) => ({
        user: userId,
      })),
      priority: taskPriority,
      startDate: taskStartDate,
      deadline: taskDeadline,
    });

    // Notify assigned members
    const notifications = assignedUsers.map((userId) => ({
      recipient: userId,
      title: "New Task Assigned",
      message: `You have been assigned a new task: ${title}`,
      type: "task-assigned",
      relatedTask: task._id,
    }));

    try {
      await Notification.insertMany(notifications);
    } catch (notificationError) {
      console.error(
        "Task assignment notification error:",
        notificationError.message
      );
    }

    return res.status(201).json({
      success: true,
      message: "Task created and assigned successfully.",
      task,
    });
  } catch (error) {
    console.error("Create task error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to create task.",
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
      tasks,
    });
  } catch (error) {
    console.error("Fetch tasks error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch tasks.",
    });
  }
};

// ===================================
// GET SINGLE TASK
// ADMIN
// ===================================
const getTaskById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }
    const task = await Task.findById(req.params.id)
      .populate("createdBy", "name email role")
      .populate("assignments.user", "name email role")
      .populate("assignments.reviewedBy", "name email");

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    return res.status(200).json({
      success: true,
      task,
    });
  } catch (error) {
    console.error("Fetch task error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch task.",
    });
  }
};

// ===================================
// UPDATE TASK
// ADMIN
// ===================================
const updateTask = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }
    const { title, description, priority, startDate, deadline } = req.body;

    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    if (title !== undefined) {
      if (
        typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 150
      ) {
        return res.status(400).json({
          success: false,
          message: "Task title must contain 1–150 characters.",
        });
      }

      task.title = title.trim();
    }
    if (description !== undefined) {
      if (
        typeof description !== "string" ||
        !description.trim() ||
        description.trim().length > 5000
      ) {
        return res.status(400).json({
          success: false,
          message: "Task description must contain 1–5000 characters.",
        });
      }

      task.description = description.trim();
    }

    if (priority !== undefined) {
      if (!["low", "medium", "high"].includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task priority.",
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
        message: "Invalid task dates.",
      });
    }

    if (task.deadline < task.startDate) {
      return res.status(400).json({
        success: false,
        message: "Deadline cannot be before the start date.",
      });
    }

    await task.save();

    return res.status(200).json({
      success: true,
      message: "Task updated successfully.",
      task,
    });
  } catch (error) {
    console.error("Update task error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update task."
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