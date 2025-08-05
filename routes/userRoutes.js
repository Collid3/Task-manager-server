const {
  getUsers,
  getUserById,
  deleteUser,
} = require("../controller/userController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = require("express").Router();

router.route("/").get(protect, adminOnly, getUsers).delete(protect, deleteUser);
router.get("/:userId", protect, adminOnly, getUserById);

module.exports = router;
