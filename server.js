require("dotenv").config();

const express = require("express");
const app = express();
const cors = require("cors");
const port = process.env.PORT;

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const taskRoutes = require("./routes/taskRoutes");
const reportRoutes = require("./routes/reportRoutes");
const connectDB = require("./config/connectDB");

app.use(
  cors({
    origin: process.env.CLIENT_URL || "*",
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());

// routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/reports", reportRoutes);

app.listen(port || 4000, () => {
  console.log("Server now running on port " + port);
  connectDB();
});
