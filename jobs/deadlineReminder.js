const cron = require("node-cron");

const Task = require("../models/Task");
const Notification = require("../models/Notification");

// Get current date in India
const getIndiaDate = (date = new Date()) => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
};

// Get notification message based on deadline
const getReminderDetails = (deadlineDate, today, tomorrow) => {
  if (deadlineDate === tomorrow) {
    return {
      title: "Upcoming Task Deadline",
      message:
        "Your assigned task deadline is tomorrow. Please complete your work on time.",
    };
  }

  if (deadlineDate === today) {
    return {
      title: "Task Due Today",
      message:
        "Your assigned task deadline is today. Please complete your task.",
    };
  }

  if (deadlineDate < today) {
    return {
      title: "Task Overdue",
      message:
        "Your assigned task deadline has passed. Please complete the pending work as soon as possible.",
    };
  }

  return null;
};

// Check deadlines and send notifications
const checkTaskDeadlines = async () => {
  try {
    console.log("Checking WorkSphere task deadlines...");

    const now = new Date();

    const today = getIndiaDate(now);

    const tomorrowDate = new Date(now);
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);

    const tomorrow = getIndiaDate(tomorrowDate);

    // Find tasks that are not completed
    const tasks = await Task.find({
      status: { $ne: "completed" },
    }).populate("assignments.user", "name role isActive");

    let notificationsSent = 0;

    for (const task of tasks) {
      if (!task.deadline) continue;

      const deadlineDate = getIndiaDate(task.deadline);

      // Skip tasks whose deadline is after tomorrow
      if (deadlineDate > tomorrow) continue;

      const reminder = getReminderDetails(deadlineDate, today, tomorrow);

      if (!reminder) continue;

      for (const assignment of task.assignments) {
        const member = assignment.user;

        // Skip deleted, inactive or completed members
        if (!member) continue;
        if (member.isActive === false) continue;
        if (assignment.status === "completed") continue;

        // Avoid duplicate notifications on the same India calendar day
        const existingNotification = await Notification.findOne({
          recipient: member._id,
          relatedTask: task._id,
          type: "deadline-reminder",
          title: reminder.title,
          createdAt: {
            $gte: new Date(new Date(`${today}T00:00:00+05:30`).getTime()),
            $lt: new Date(new Date(`${tomorrow}T00:00:00+05:30`).getTime()),
          },
        });

        if (existingNotification) continue;

        await Notification.create({
          recipient: member._id,
          title: reminder.title,
          message: `${task.title}: ${reminder.message}`,
          type: "deadline-reminder",
          relatedTask: task._id,
        });

        notificationsSent++;
      }
    }

    console.log(
      `Deadline check completed. Notifications sent: ${notificationsSent}`,
    );
    return notificationsSent;
  } catch (error) {
    console.error("Deadline reminder error:", error.message);

    throw error;
  }
};

// Run automatically every day at 9:00 AM India time
const startDeadlineReminder = () => {
  cron.schedule(
    "0 9 * * *",
    () => {
      checkTaskDeadlines();
    },
    {
      timezone: "Asia/Kolkata",
    },
  );

  console.log("WorkSphere Deadline Reminder Scheduler Started.");
  console.log("Automatic check time: Every day at 9:00 AM IST");
};

module.exports = {
  startDeadlineReminder,
  checkTaskDeadlines,
};
