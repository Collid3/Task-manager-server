const router = require("express").Router();
const {
  loginUser,
  registerUser,
  updateUserProfile,
  getUserProfile,
} = require("../controller/authController");
const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/multer");

router.post("/register", upload.single("image"), registerUser);
router.post("/login", loginUser);

router
  .route("/profile")
  .get(protect, getUserProfile)
  .put(protect, updateUserProfile);

module.exports = router;
