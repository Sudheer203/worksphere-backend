require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/database");
const User = require("./models/User");

// Deadline Reminder Scheduler
const {
    startDeadlineReminder
} = require("./jobs/deadlineReminder");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Home API
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        project: "WorkSphere",
        company: "SQ Technologies",
        description: "Smart Team & Work Management Platform",
        message: "WorkSphere Backend is Running!"
    });
});

// Health API
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        application: "WorkSphere",
        server: "Running",
        database: User.db.readyState === 1
            ? "Connected"
            : "Disconnected",
        databaseName: User.db.name,
        environment: process.env.NODE_ENV
    });
});

// Authentication Routes
app.use("/api/auth", require("./routes/authRoutes"));

// Admin Routes
app.use("/api/admin", require("./routes/adminRoutes"));
app.use(
    "/api/admin/daily-updates",
    require("./routes/adminDailyUpdateRoutes")
);

// Analytics Routes
app.use("/api/analytics", require("./routes/analyticsRoutes"));
app.use(
    "/api/analytics/members",
    require("./routes/memberAnalyticsRoutes")
);

// Reports Routes
app.use("/api/reports", require("./routes/reportRoutes"));

// Notification Routes
app.use(
    "/api/notifications",
    require("./routes/notificationRoutes")
);

// Task Routes
app.use("/api/tasks", require("./routes/taskRoutes"));
app.use(
    "/api/member/tasks",
    require("./routes/memberTaskRoutes")
);

// Daily Update Routes
app.use(
    "/api/daily-updates",
    require("./routes/dailyUpdateRoutes")
);

// Server Configuration
const PORT = process.env.PORT || 5000;

// Start Server
const startServer = async () => {
    try {

        // Connect MongoDB
        await connectDB();

        console.log("MongoDB Connected Successfully!");

        // Start Automatic Deadline Reminder Scheduler
        startDeadlineReminder();

        // Start Express Server
        app.listen(PORT, "0.0.0.0", () => {

            console.log("--------------------------------");
            console.log("WORKSPHERE BACKEND STARTED");
            console.log(`Server Port: ${PORT}`);
            console.log(`Environment: ${process.env.NODE_ENV}`);
            console.log("--------------------------------");

        });

    } catch (error) {

        console.error("Unable to start WorkSphere server.");
        console.error(error.message);

        process.exit(1);

    }
};

startServer();