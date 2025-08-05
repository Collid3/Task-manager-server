const taskModel = require("../models/Task");

const getDashboardData = async (req, res) => {
  try {
    const totalTasks = await taskModel.countDocuments({});
    const pendingTasks = await taskModel.countDocuments({ status: "Pending" });
    const inProgressTasks = await taskModel.countDocuments({
      status: "In Progress",
    });
    const completedTasks = await taskModel.countDocuments({
      status: "Completed",
    });

    const overdueTasks = await taskModel.countDocuments({
      status: { $ne: "Completed" },
      dueDate: { $lt: new Date() },
    });

    // Task status statistics
    const taskStatuses = ["Pending", "In Progress", "Completed"];

    const taskDistributionRaw = await taskModel.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const taskDistribution = taskStatuses.reduce((acc, status) => {
      const formattedKey = status.replace(/\s+/g, ""); // removes spaces from the status
      acc[formattedKey] =
        taskDistributionRaw.find((item) => item._id === status)?.count || 0;

      return acc;
    }, {});
    taskDistribution["All"] = totalTasks;

    // Task priority statistics
    const taskPriorities = ["Low", "Medium", "High"];

    const taskPriorityLevelsRaw = await taskModel.aggregate([
      {
        $group: {
          _id: "$priority",
          count: { $sum: 1 },
        },
      },
    ]);

    const taskPriorityLevels = taskPriorities.reduce((acc, priority) => {
      acc[priority] =
        taskPriorityLevelsRaw.find((item) => item._id === priority)?.count || 0;

      return acc;
    }, {});

    // Previous 10 tasks
    const recentTasks = await taskModel
      .find({})
      .sort({ createdAt: -1 })
      .limit(10)
      .select("title status priority dueDate createdAt");

    res.json({
      success: true,
      stats: {
        statistics: {
          totalTasks,
          pendingTasks,
          inProgressTasks,
          completedTasks,
          overdueTasks,
        },
        charts: {
          taskDistribution,
          taskPriorityLevels,
        },
        recentTasks,
      },
    });
  } catch (error) {
    res.json({ success: false, message: "Server error", error: error.message });
  }
};

const getUserDashboardData = async (req, res) => {
  try {
    const userId = req.user._id;

    const totalTasks = await taskModel.countDocuments({ assignedTo: userId });
    const pendingTasks = await taskModel.countDocuments({
      assignedTo: userId,
      status: "Pending",
    });
    const inProgressTasks = await taskModel.countDocuments({
      assignedTo: userId,
      status: "In Progress",
    });
    const completedTasks = await taskModel.countDocuments({
      assignedTo: userId,
      status: "Completed",
    });

    const overdueTasks = await taskModel.countDocuments({
      assignedTo: userId,
      status: { $ne: "Completed" },
      dueDate: { $lt: new Date() },
    });

    // Task status statistics
    const taskStatuses = ["Pending", "In Progress", "Completed"];

    const taskDistributionRaw = await taskModel.aggregate([
      {
        $match: { assignedTo: userId },
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const taskDistribution = taskStatuses.reduce((acc, status) => {
      const formattedKey = status.replace(/\s+/g, ""); // removes spaces from the status
      acc[formattedKey] =
        taskDistributionRaw.find((item) => item._id === status)?.count || 0;

      return acc;
    }, {});
    taskDistribution["All"] = totalTasks;

    // Task priority statistics
    const taskPriorities = ["Low", "Medium", "High"];

    const taskPriorityLevelsRaw = await taskModel.aggregate([
      {
        $match: { assignedTo: userId },
      },
      {
        $group: {
          _id: "$priority",
          count: { $sum: 1 },
        },
      },
    ]);

    const taskPriorityLevels = taskPriorities.reduce((acc, priority) => {
      acc[priority] =
        taskPriorityLevelsRaw.find((item) => item._id === priority)?.count || 0;

      return acc;
    }, {});

    // Previous 10 tasks
    const recentTasks = await taskModel
      .find({ assignedTo: userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .select("title status priority dueDate createdAt");

    const stats = {
      statistics: {
        totalTasks,
        pendingTasks,
        inProgressTasks,
        completedTasks,
        overdueTasks,
      },
      charts: {
        taskDistribution,
        taskPriorityLevels,
      },
      recentTasks,
    };

    res.json({
      success: true,
      stats,
    });
  } catch (error) {
    res.json({ success: false, message: "Server error", error: error.message });
  }
};

const createTask = async (req, res) => {
  const {
    title,
    description,
    priority,
    dueDate,
    assignedTo,
    attachments,
    todoChecklist,
  } = req.body;

  if (!Array.isArray(assignedTo)) {
    return res.json({
      success: false,
      message: "AssignedTo must be an array of user IDs",
    });
  }

  const task = await taskModel.create({
    title,
    description,
    priority,
    dueDate,
    assignedTo,
    attachments,
    todoChecklist,
  });

  res.json({ success: true, task, message: "Task created successfully" });
};

const getTasks = async (req, res) => {
  try {
    const { status } = req.query;
    let filter = {};
    if (status) {
      filter.status = status;
    }

    let tasks;

    if (req.user.role === "admin") {
      tasks = await taskModel
        .find(filter)
        .populate("assignedTo", "name email image");
    } else {
      tasks = await taskModel
        .find({ ...filter, assignedTo: req.user._id })
        .populate("assignedTo", "name email image");
    }

    // add completed todoChecklist count to each task
    tasks = await Promise.all(
      tasks.map(async (task) => {
        const completedCount = task.todoChecklist.filter(
          (todoItem) => todoItem.completed
        ).length;

        return { ...task._doc, completedTodoCount: completedCount };
      })
    );

    // Status summary counts
    const allTasks = await taskModel.countDocuments(
      req.user.role === "admin" ? {} : { assignedTo: req.user._id }
    );

    const pendingTasks = await taskModel.countDocuments({
      ...filter,
      status: "Pending",
      ...(req.user.role !== "admin" && { assignedTo: req.user._id }),
    });

    const inProgressTasks = await taskModel.countDocuments({
      ...filter,
      status: "In progress",
      ...(req.user.role !== "admin" && { assignedTo: req.user._id }),
    });

    const completedTasks = await taskModel.countDocuments({
      ...filter,
      status: "Completed",
      ...(req.user.role !== "admin" && { assignedTo: req.user._id }),
    });

    const tasksData = {
      tasks,
      statusSummary: {
        allTasks,
        pendingTasks,
        inProgressTasks,
        completedTasks,
      },
    };

    res.json({
      success: true,
      tasksData,
    });
  } catch (error) {
    res.json({ success: false, message: "Server error", error: error.message });
  }
};

const getTaskById = async (req, res) => {
  try {
    const task = await taskModel
      .findById(req.params.taskId)
      .populate("assignedTo", "_id name email image");
    if (!task) {
      return res.json({ success: false, message: "Task not found" });
    }

    res.json({ success: true, task });
  } catch (error) {
    res.json({ success: false, message: "Server error", error: error.message });
  }
};

const updateTask = async (req, res) => {
  try {
    const task = await taskModel.findById(req.params.taskId);
    if (!task) {
      return res.json({ success: false, message: "Task not found" });
    }

    task.title = req.body.title || task.title;
    task.description = req.body.description || task.description;
    task.priority = req.body.priority || task.priority;
    task.dueDate = req.body.dueDate || task.dueDate;
    task.todoChecklist = req.body.todoChecklist || task.todoChecklist;
    task.attachments = req.body.attachments || task.attachments;

    if (req.body.assignedTo) {
      if (!Array.isArray(req.body.assignedTo)) {
        return res.json({
          success: false,
          message: "AssignedTo must be an array",
        });
      }

      task.assignedTo = req.body.assignedTo;
    }

    const updatedTask = await task.save();

    res.json({
      success: true,
      updatedTask,
      message: "Task updated successfully",
    });
  } catch (error) {
    res.json({ success: false, message: "Server error", error: error.message });
  }
};

const deleteTask = async (req, res) => {
  try {
    const task = await taskModel.findById(req.params.taskId);
    if (!task) {
      return res.json({ success: false, message: "Task not found" });
    }

    await taskModel.deleteOne({ _id: task._id });

    res.json({ success: true, message: "Task successfully deleted" });
  } catch (error) {
    res.json({ success: false, message: "Server error", error: error.message });
  }
};

const updateTaskChecklist = async (req, res) => {
  try {
    const { todoChecklist } = req.body;

    const task = await taskModel
      .findById(req.params.taskId)
      .populate("assignedTo", "name image email");
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (task.assignedTo.includes(req.user._id && req.user.role !== "admin")) {
      return res.json({
        success: false,
        message: "Unauthorized access to update checklist",
      });
    }

    task.todoChecklist = todoChecklist;

    const completedTodos = task.todoChecklist.filter(
      (todoItem) => todoItem.completed
    ).length;

    const totalItems = task.todoChecklist.length;

    task.progress =
      totalItems > 0 ? Math.round((completedTodos / totalItems) * 100) : 0;

    if (task.progress === 100) {
      task.status = "Completed";
    } else if (task.progress > 0) {
      task.status = "In Progress";
    } else {
      task.status = "Pending";
    }

    const updatedTask = await task.save();
    res.json({
      success: true,
      updatedTask,
      message: "Task checklist successfully updated",
    });
  } catch (error) {
    res.json({ success: false, message: "Server error", error: error.message });
  }
};

module.exports = {
  getDashboardData,
  getUserDashboardData,
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  updateTaskChecklist,
};
