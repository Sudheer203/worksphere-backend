require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/database");
const User = require("./models/User");
const { startDeadlineReminder } = require("./jobs/deadlineReminder");

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://worksphere-frontend-2ihk.onrender.com",
  "https://localhost",
  "capacitor://localhost",
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header
      // (such as native mobile apps and server-to-server requests)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS."));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Home API
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    project: "WorkSphere",
    company: "SQ Technologies",
    description: "Smart Team & Work Management Platform",
    message: "WorkSphere Backend is Running!",
  });
});

// Health API
app.get("/api/health", (req, res) => {
  const isDatabaseConnected = User.db.readyState === 1;

  res.status(isDatabaseConnected ? 200 : 503).json({
    success: isDatabaseConnected,
    application: "WorkSphere",
    server: "Running",
    database: isDatabaseConnected ? "Connected" : "Disconnected",
  });
});

// Authentication Routes
app.use("/api/auth", require("./routes/authRoutes"));

// Admin Approval Routes
app.use("/api/admin/approvals", require("./routes/adminApprovalRoutes"));

// Admin Routes
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/admin/daily-updates", require("./routes/adminDailyUpdateRoutes"));

// Analytics Routes
app.use("/api/analytics", require("./routes/analyticsRoutes"));
app.use("/api/analytics/members", require("./routes/memberAnalyticsRoutes"));

// Reports Routes
app.use("/api/reports", require("./routes/reportRoutes"));

// Notification Routes
app.use("/api/notifications", require("./routes/notificationRoutes"));

// Task Routes
app.use("/api/tasks", require("./routes/taskRoutes"));
app.use("/api/member/tasks", require("./routes/memberTaskRoutes"));

// Daily Update Routes
app.use("/api/daily-updates", require("./routes/dailyUpdateRoutes"));

// Server Configuration
const PORT = process.env.PORT || 5000;

// Start Server
const startServer = async () => {
  try {
    await connectDB();

    // Start Automatic Deadline Reminder Scheduler
    startDeadlineReminder();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`WorkSphere backend running on port ${PORT}.`);
    });
  } catch (error) {
    console.error("Unable to start WorkSphere server:", error.message);
    process.exit(1);
  }
};

startServer();
