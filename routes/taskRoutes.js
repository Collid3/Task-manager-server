const router = require("express").Router();
const {
  getDashboardData,
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  updateTaskStatus,
  updateTaskChecklist,
  getUserDashboardData,
} = require("../controller/taskController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.get("/dashboard-data", protect, adminOnly, getDashboardData);
router.get("/user-dashboard-data", protect, getUserDashboardData);

router.route("/").get(protect, getTasks).post(protect, adminOnly, createTask);

router
  .route("/:taskId")
  .get(protect, getTaskById)
  .put(protect, adminOnly, updateTask)
  .delete(protect, adminOnly, deleteTask);

router.put("/todo/:taskId", protect, updateTaskChecklist);

module.exports = router;
