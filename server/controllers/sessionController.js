const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "../data/sessions.json");

// Ensure sessions.json exists
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2));
}

// GET all sessions
exports.getSessions = (req, res) => {
  try {
    const data = fs.readFileSync(DATA_FILE, "utf-8");
    const sessions = JSON.parse(data);
    res.json(sessions);
  } catch (error) {
    res.status(500).json({ error: "Error reading sessions" });
  }
};

// CREATE session
exports.createSession = (req, res) => {
  try {
    const data = fs.readFileSync(DATA_FILE, "utf-8");
    const sessions = JSON.parse(data);

    const newSession = {
      id: Date.now().toString(),
      taskId: req.body.taskId || "",
      taskTitle: req.body.taskTitle || "Independent focus block",
      minutes: req.body.minutes || 25,
      finishedAt: req.body.finishedAt || new Date().toISOString(),
    };

    sessions.push(newSession);

    fs.writeFileSync(DATA_FILE, JSON.stringify(sessions, null, 2));

    res.json(newSession);
  } catch (error) {
    res.status(500).json({ error: "Error saving session" });
  }
};