const jwt = require("jsonwebtoken");
const userModel = require("../models/User");

const protect = async (req, res, next) => {
  try {
    let token = req.headers.authorization;
    if (token && token.startsWith("Bearer")) {
      token = token.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await userModel.findById(decoded.id).select("-password");
      next();
    }
  } catch (error) {
    res.json({ success: false, message: "Token failed", error: error.message });
  }
};

const adminOnly = async (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    res.json({ success: false, message: "Access denied! Admins only" });
  }
};

module.exports = { protect, adminOnly };
