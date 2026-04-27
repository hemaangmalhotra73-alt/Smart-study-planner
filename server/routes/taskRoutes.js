const express = require("express");
const router = express.Router();

// Import ALL controller functions correctly
const {
  getTasks,
  createTask,
  deleteTask,
  updateTask,
} = require("../controllers/taskController");

// Routes
router.get("/", getTasks);        // Get all tasks
router.post("/", createTask);     // Create new task
router.delete("/:id", deleteTask); // Delete task
router.put("/:id", updateTask);   // Update task

module.exports = router;