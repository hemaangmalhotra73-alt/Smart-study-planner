const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "../data/tasks.json");

// GET all tasks
exports.getTasks = (req, res) => {
  try {
    const data = fs.readFileSync(DATA_FILE, "utf-8");
    const tasks = JSON.parse(data);
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: "Error reading tasks" });
  }
};

// CREATE task
exports.createTask = (req, res) => {
  try {
    const data = fs.readFileSync(DATA_FILE, "utf-8");
    const tasks = JSON.parse(data);

    const newTask = {
      id: Date.now(),
      title: req.body.title,
      completed: false,
    };

    tasks.push(newTask);

    fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));

    res.json(newTask);
  } catch (error) {
    res.status(500).json({ error: "Error saving task" });
  }
};

// DELETE task
exports.deleteTask = (req, res) => {
  try {
    const id = parseInt(req.params.id);

    const data = fs.readFileSync(DATA_FILE, "utf-8");
    let tasks = JSON.parse(data);

    tasks = tasks.filter((task) => task.id !== id);

    fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));

    res.json({ message: "Task deleted" });
  } catch (error) {
    res.status(500).json({ error: "Error deleting task" });
  }
};

// UPDATE task
exports.updateTask = (req, res) => {
  try {
    const id = parseInt(req.params.id);

    const data = fs.readFileSync(DATA_FILE, "utf-8");
    let tasks = JSON.parse(data);

    tasks = tasks.map((task) =>
      task.id === id ? { ...task, ...req.body } : task
    );

    fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));

    res.json({ message: "Task updated" });
  } catch (error) {
    res.status(500).json({ error: "Error updating task" });
  }
};