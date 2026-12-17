const mongoose = require("mongoose");

// Individual member progress and approval inside a task
const taskAssignmentSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        progress: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },

        status: {
            type: String,
            enum: ["pending", "in-progress", "completed"],
            default: "pending"
        },

        workDescription: {
            type: String,
            default: ""
        },

        // Completion submission details
        completionNote: {
            type: String,
            default: ""
        },

        submittedAt: {
            type: Date,
            default: null
        },

        // Admin approval status
        approvalStatus: {
            type: String,
            enum: [
                "not-submitted",
                "pending-review",
                "approved",
                "rejected"
            ],
            default: "not-submitted"
        },

        adminReviewNote: {
            type: String,
            default: ""
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        reviewedAt: {
            type: Date,
            default: null
        },

        updatedAt: {
            type: Date,
            default: Date.now
        }
    },
    { _id: false }
);

// Main Task Schema
const taskSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        assignmentType: {
            type: String,
            enum: ["individual", "group"],
            required: true
        },

        assignments: {
            type: [taskAssignmentSchema],
            validate: {
                validator: function (assignments) {
                    return assignments.length > 0;
                },
                message: "At least one team member must be assigned."
            }
        },

        priority: {
            type: String,
            enum: ["low", "medium", "high"],
            default: "medium"
        },

        startDate: {
            type: Date,
            default: Date.now
        },

        deadline: {
            type: Date,
            required: true
        },

        status: {
            type: String,
            enum: ["pending", "in-progress", "completed"],
            default: "pending"
        },

        overallProgress: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        }
    },
    {
        timestamps: true
    }
);

// Export Task Model
const Task = mongoose.model("Task", taskSchema);

module.exports = Task;
