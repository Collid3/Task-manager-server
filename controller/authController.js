const userModel = require("../models/User");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const uploadImage = require("../util/uploadImage");

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const registerUser = async (req, res) => {
  try {
    const { name, email, password, adminTokenInvite } = JSON.parse(
      req.body.userDetails
    );

    const image = req.file || "";

    const userExists = await userModel.findOne({ email }).exec();
    if (userExists) {
      return res.json({ success: false, message: "User already exists" });
    }

    // check for admin invite
    let role = "member";
    if (
      adminTokenInvite &&
      adminTokenInvite === process.env.ADMIN_INVITE_TOKEN
    ) {
      role = "admin";
    }

    // encrypt password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const uploadedImage = await uploadImage(image);

    const user = await userModel.create({
      name,
      email,
      password: hashedPassword,
      image: uploadedImage || "",
      role,
    });

    res.json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        image,
        role: user.role,
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    console.log(error);

    res.json({ success: false, message: "Server error", error: error.message });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.json({ success: false, message: "All fields are required" });
    }

    const user = await userModel.findOne({ email }).exec();
    if (!user) {
      return res.json({
        success: false,
        success: false,
        message: "Incorrect email or password",
      });
    }

    const correctPassword = await bcrypt.compare(password, user.password);
    if (!correctPassword) {
      return res.json({
        success: false,
        message: "Incorrect email or password",
      });
    }

    res.json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        image: user.image,
        role: user.role,
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    res.json({ success: false, message: "Server error", error: error.message });
  }
};

const getUserProfile = async (req, res) => {
  try {
    const user = await userModel.findById(req.user._id).select("-password");
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    res.json({ success: true, user });
  } catch (error) {
    res.json({ success: false, message: "Server error", error: error.message });
  }
};

const updateUserProfile = async (req, res) => {
  try {
    const user = await userModel.findById(req.user._id).select("-password");
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    user.name = req.body.name || user.name;
    user.email = req.body.email || user.email;

    if (req.body.password) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(req.body.password, salt);
      user.password = hashedPassword;
    }

    // uploaded as FileReader dataUrl from client
    let uploadedImage = user.image;
    if (req.body.image) {
      uploadedImage = uploadImage(req.body.image);
    }

    const updatedUser = await user.save();

    res.json({
      success: true,
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        image: uploadedImage,
        role: updatedUser.role,
        token: generateToken(updatedUser._id),
      },
    });
  } catch (error) {
    res.json({ success: false, message: "Server error", error: error.message });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
};
