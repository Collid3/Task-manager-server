const userModel = require("../models/User");
const taskModel = require("../models/Task");

const getUsers = async (req, res) => {
  try {
    const users = await userModel.find({ role: "member" }).select("-password");

    const usersWithTaskCounts = await Promise.all(
      users.map(async (user) => {
        const pendingTasks = await taskModel.countDocuments({
          assignedTo: user._id,
          status: "Pending",
        });

        const inProgressTasks = await taskModel.countDocuments({
          assignedTo: user._id,
          status: "In progress",
        });

        const completedTasks = await taskModel.countDocuments({
          assignedTo: user._id,
          status: "Completed",
        });

        return {
          ...user._doc,
          pendingTasks,
          inProgressTasks,
          completedTasks,
        };
      })
    );

    res.json({ success: true, users: usersWithTaskCounts });
  } catch (error) {
    res.json({
      success: false,
      message: "Server error ",
      error: error.message,
    });
  }
};

const getUserById = async (req, res) => {
  try {
    const user = await userModel
      .findById(req.params.userId)
      .select("-password");
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    res.json({ success: false, user });
  } catch (error) {
    res.json({
      success: false,
      message: "Server error ",
      error: error.message,
    });
  }
};

const deleteUser = async (req, res) => {
  try {
    const user = await userModel.findById(req.user._id).select("-password");
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    await userModel.deleteOne({ _id: req.user._id });
    res.json({ success: true, message: "User deleted successfully" });
  } catch (error) {
    res.json({ success: false, message: "Server error", error: error.message });
  }
};

module.exports = { getUsers, getUserById, deleteUser };
