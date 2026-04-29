const express = require("express");
const router = express.Router();

// Import controller functions
const {
  getSessions,
  createSession,
} = require("../controllers/sessionController");

// Routes
router.get("/", getSessions);        // Get all sessions
router.post("/", createSession);     // Create new session

module.exports = router;