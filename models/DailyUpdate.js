const mongoose = require("mongoose");

const dailyUpdateSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        date: {
            type: Date,
            required: true
        },

        todayWork: {
            type: String,
            required: true,
            trim: true
        },

        tomorrowPlan: {
            type: String,
            required: true,
            trim: true
        },

        progress: {
            type: Number,
            required: true,
            min: 0,
            max: 100
        },

        task: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            default: null
        }
    },
    {
        timestamps: true
    }
);

// One daily update per user per date
dailyUpdateSchema.index(
    { user: 1, date: 1 },
    { unique: true }
);

const DailyUpdate = mongoose.model(
    "DailyUpdate",
    dailyUpdateSchema
);

module.exports = DailyUpdate;