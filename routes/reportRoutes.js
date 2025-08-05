const {
  exportTasksReport,
  exportUsersReport,
} = require("../controller/reportController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = require("express").Router();

router.get("/tasks", protect, adminOnly, exportTasksReport);
router.get("/users", protect, adminOnly, exportUsersReport);

module.exports = router;
