import { useEffect, useRef, useState } from "react";
import axios from "axios";
import "./App.css";

const STORAGE_KEYS = {
  tasks: "smart-study-planner.tasks.v5",
  sessions: "smart-study-planner.sessions.v5",
};

const ROUTES = ["/", "/planner", "/focus", "/insights"];
const DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const PRIORITIES = ["critical", "high", "medium", "low"];
const PRIORITY_ORDER = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};
const MAX_ATTACHMENTS = 3;
const MAX_FILE_SIZE_MB = 2;
const SUPPORTED_EXTENSIONS = [".pdf", ".png", ".doc", ".docx"];
const FILE_ACCEPT =
  ".pdf,.png,.doc,.docx,application/pdf,image/png,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const ROTATING_LINES = [
  "A planner should feel like a cockpit, not a school assignment.",
  "Deep work gets easier when the interface looks like it means business.",
  "Structure, pressure, rhythm, recovery. That is how good study systems win.",
];

const NAV_ITEMS = [
  {
    route: "/",
    label: "Dashboard",
    meta: "Command center, spotlight tasks, live overview",
    number: "01",
  },
  {
    route: "/planner",
    label: "Planner",
    meta: "Build sessions, edit tasks, filter everything",
    number: "02",
  },
  {
    route: "/focus",
    label: "Focus Room",
    meta: "Timer, intense study mode, session history",
    number: "03",
  },
  {
    route: "/insights",
    label: "Insights",
    meta: "Completion rate, subject load, pressure map",
    number: "04",
  },
];

function toLocalISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDaysISO(days) {
  const next = new Date();
  next.setDate(next.getDate() + days);
  return toLocalISO(next);
}

function getCurrentDayName() {
  const nativeDay = new Date().getDay();
  const mondayFirst = nativeDay === 0 ? 6 : nativeDay - 1;
  return DAY_NAMES[mondayFirst];
}

function makeBlankForm() {
  return {
    title: "",
    subject: "Mathematics",
    topic: "",
    dueDate: addDaysISO(2),
    priority: "high",
    status: "scheduled",
    minutes: 60,
    energy: "deep",
    mode: "sprint",
    studyDay: getCurrentDayName(),
    notes: "",
    tags: "revision, practice",
    attachments: [],
  };
}

const seedTasks = [
  {
    id: "seed-1",
    title: "Finish electrostatics derivations",
    subject: "Physics",
    topic: "Coulomb's Law mastery sprint",
    dueDate: addDaysISO(1),
    priority: "critical",
    status: "in-progress",
    minutes: 90,
    energy: "deep",
    mode: "sprint",
    studyDay: "Monday",
    notes: "Derivations first. Then solve at least 20 numericals without looking at notes.",
    tags: ["revision", "numericals"],
    attachments: [],
    createdAt: new Date().toISOString(),
  },
  {
    id: "seed-2",
    title: "Organic chemistry concept compression",
    subject: "Chemistry",
    topic: "Reaction mechanism map",
    dueDate: addDaysISO(3),
    priority: "high",
    status: "scheduled",
    minutes: 70,
    energy: "deep",
    mode: "flow",
    studyDay: "Tuesday",
    notes: "Rebuild the reaction tree from memory and highlight confusion zones.",
    tags: ["mechanisms", "memory"],
    attachments: [],
    createdAt: new Date().toISOString(),
  },
  {
    id: "seed-3",
    title: "Timed calculus PYQ round",
    subject: "Mathematics",
    topic: "Applications of Derivatives",
    dueDate: addDaysISO(0),
    priority: "critical",
    status: "scheduled",
    minutes: 80,
    energy: "deep",
    mode: "sprint",
    studyDay: "Wednesday",
    notes: "Solve under timer pressure and mark every hesitation point.",
    tags: ["pyq", "timed"],
    attachments: [],
    createdAt: new Date().toISOString(),
  },
  {
    id: "seed-4",
    title: "History flashcard polish",
    subject: "History",
    topic: "National movement quick retention block",
    dueDate: addDaysISO(-1),
    priority: "medium",
    status: "scheduled",
    minutes: 40,
    energy: "light",
    mode: "review",
    studyDay: "Thursday",
    notes: "Light pass, then one final oral recall without cards.",
    tags: ["flashcards", "retention"],
    attachments: [],
    createdAt: new Date().toISOString(),
  },
  {
    id: "seed-5",
    title: "Biology diagram run",
    subject: "Biology",
    topic: "Human heart and nephron labeling",
    dueDate: addDaysISO(4),
    priority: "high",
    status: "completed",
    minutes: 55,
    energy: "balanced",
    mode: "review",
    studyDay: "Friday",
    notes: "Focus on precision, speed, and clean labels.",
    tags: ["diagrams", "labeling"],
    attachments: [],
    createdAt: new Date().toISOString(),
  },
];

function getRouteFromHash() {
  if (typeof window === "undefined") return "/";
  const hashRoute = window.location.hash.replace("#", "") || "/";
  return ROUTES.includes(hashRoute) ? hashRoute : "/";
}

function readStorage(key, fallback) {
  try {
    if (typeof window === "undefined") return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(key, JSON.stringify(value));
  }
}
function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function fetchTasks() {
  try {
    const response = await axios.get('http://localhost:5000/api/tasks');
    return response.data.map(normalizeTask);
  } catch (error) {
    console.error('Error fetching tasks:', error);
    const fallback = readStorage(STORAGE_KEYS.tasks, []);
    return fallback.length ? fallback.map(normalizeTask) : seedTasks.map(normalizeTask);
  }
}

async function saveTask(task, editing = false) {
  try {
    if (editing) {
      await axios.put(`http://localhost:5000/api/tasks/${task.id}`, task);
      return task;
    }

    const response = await axios.post('http://localhost:5000/api/tasks', task);
    return normalizeTask(response.data);
  } catch (error) {
    console.error('Error saving task:', error);
    throw error;
  }
}

async function deleteTaskAPI(id) {
  try {
    await axios.delete(`http://localhost:5000/api/tasks/${id}`);
  } catch (error) {
    console.error('Error deleting task:', error);
    throw error;
  }
}

async function fetchSessions() {
  try {
    const response = await axios.get('http://localhost:5000/api/sessions');
    return response.data.map(normalizeSession);
  } catch (error) {
    console.error('Error fetching sessions:', error);
    return readStorage(STORAGE_KEYS.sessions, []).map(normalizeSession);
  }
}

async function saveSession(session) {
  try {
    const response = await axios.post('http://localhost:5000/api/sessions', session);
    return normalizeSession(response.data);
  } catch (error) {
    console.error('Error saving session:', error);
    return null;
  }
}

function parseTags(value) {
  return String(value || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function parseDateValue(value) {
  return new Date(`${value}T12:00:00`);
}

function formatDate(value, options = { day: "numeric", month: "short" }) {
  if (!value) return "No date";
  return new Intl.DateTimeFormat("en-IN", options).format(parseDateValue(value));
}

function formatClock(date) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

function formatTimer(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function getDaysLeft(value) {
  if (!value) return null;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const target = parseDateValue(value);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - start) / (1000 * 60 * 60 * 24));
}

function humanizeDue(value) {
  const daysLeft = getDaysLeft(value);
  if (daysLeft === null) return "Open date";
  if (daysLeft < 0) return `${Math.abs(daysLeft)} day overdue`;
  if (daysLeft === 0) return "Due today";
  if (daysLeft === 1) return "Due tomorrow";
  return `${daysLeft} days left`;
}

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function getFileExtension(name = "") {
  const lower = name.toLowerCase();
  const lastDot = lower.lastIndexOf(".");
  return lastDot >= 0 ? lower.slice(lastDot) : "";
}

function getAttachmentKind(type = "", name = "") {
  const extension = getFileExtension(name);
  if (type.includes("image/png") || extension === ".png") return "image";
  if (type.includes("pdf") || extension === ".pdf") return "pdf";
  if (
    type.includes("msword") ||
    type.includes("officedocument.wordprocessingml.document") ||
    extension === ".doc" ||
    extension === ".docx"
  ) {
    return "document";
  }
  return "file";
}

function isSupportedFile(file) {
  const extension = getFileExtension(file.name);
  return SUPPORTED_EXTENSIONS.includes(extension);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}`));

    reader.readAsDataURL(file);
  });
}

function normalizeAttachment(item) {
  if (!item) return null;

  return {
    id: item.id || createId(),
    name: item.name || "attachment",
    type: item.type || "",
    size: Number(item.size || 0),
    kind: item.kind || getAttachmentKind(item.type || "", item.name || ""),
    dataUrl: item.dataUrl || "",
  };
}

function normalizeTask(task, index = 0) {
  const fallbackDay = DAY_NAMES[index % DAY_NAMES.length];
  const rawTags = Array.isArray(task?.tags)
    ? task.tags
    : typeof task?.tags === "string"
      ? parseTags(task.tags)
      : [];

  const rawAttachments = Array.isArray(task?.attachments)
    ? task.attachments
    : [];

  return {
    id: String(task?.id || createId()),
    title: task?.title || task?.text || `Study task ${index + 1}`,
    subject: task?.subject || "General",
    topic: task?.topic || "",
    dueDate: task?.dueDate || addDaysISO(index + 1),
    priority: PRIORITIES.includes(task?.priority) ? task.priority : "medium",
    status:
      task?.status === "completed" || task?.completed
        ? "completed"
        : task?.status === "in-progress"
          ? "in-progress"
          : "scheduled",
    minutes: Math.max(15, Number(task?.minutes || task?.durationMinutes || 45)),
    energy:
      task?.energy === "deep" || task?.energy === "balanced" || task?.energy === "light"
        ? task.energy
        : "balanced",
    mode:
      task?.mode === "sprint" || task?.mode === "flow" || task?.mode === "review"
        ? task.mode
        : "sprint",
    studyDay: DAY_NAMES.includes(task?.studyDay) ? task.studyDay : fallbackDay,
    notes: task?.notes || "",
    tags: rawTags,
    attachments: rawAttachments
      .map(normalizeAttachment)
      .filter((item) => item && item.dataUrl),
    createdAt: task?.createdAt || new Date().toISOString(),
    updatedAt: task?.updatedAt || new Date().toISOString(),
  };
}

function normalizeSession(session) {
  return {
    id: session?.id || createId(),
    taskId: session?.taskId || "",
    taskTitle: session?.taskTitle || "Independent focus block",
    minutes: Math.max(1, Number(session?.minutes || 25)),
    finishedAt: session?.finishedAt || new Date().toISOString(),
  };
}

function sortTasks(a, b) {
  const aDone = a.status === "completed";
  const bDone = b.status === "completed";

  if (aDone && !bDone) return 1;
  if (!aDone && bDone) return -1;

  const aDate = a.dueDate || "9999-99-99";
  const bDate = b.dueDate || "9999-99-99";
  const dateCompare = aDate.localeCompare(bDate);

  if (dateCompare !== 0) return dateCompare;

  return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];
}

function App() {
  const fileInputRef = useRef(null);

  const [route, setRoute] = useState(getRouteFromHash);
  const [tasks, setTasks] = useState(() =>
    readStorage(STORAGE_KEYS.tasks, []).map(normalizeTask)
  );
  const [sessions, setSessions] = useState([]);
  const [form, setForm] = useState(makeBlankForm);
  const [editingId, setEditingId] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    priority: "all",
    status: "all",
    subject: "all",
    energy: "all",
  });
  const [focusMinutes, setFocusMinutes] = useState(45);
  const [timeLeft, setTimeLeft] = useState(45 * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const focusEndTimeRef = useRef(null);
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [now, setNow] = useState(new Date());
  const [rotatingLineIndex, setRotatingLineIndex] = useState(0);
  const [flashMessage, setFlashMessage] = useState("");

  const todayKey = toLocalISO(new Date());
  const activeTasks = tasks.filter((task) => task.status !== "completed");
  const completedTasks = tasks.filter((task) => task.status === "completed");
  const overdueTasks = tasks.filter(
    (task) => task.status !== "completed" && task.dueDate && task.dueDate < todayKey
  );

  useEffect(() => {
    if (typeof window !== "undefined" && !window.location.hash) {
      window.location.hash = "/";
    }

    const onHashChange = () => setRoute(getRouteFromHash());
    window.addEventListener("hashchange", onHashChange);

    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    fetchTasks().then(setTasks);
  }, []);

  useEffect(() => {
    fetchSessions().then(setSessions);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [route]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.tasks, tasks);
  }, [tasks]);

  useEffect(() => {
    const clock = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    const rotator = window.setInterval(() => {
      setRotatingLineIndex((current) => (current + 1) % ROTATING_LINES.length);
    }, 4200);

    return () => window.clearInterval(rotator);
  }, []);

  useEffect(() => {
    if (!focusRunning) {
      return undefined;
    }

    if (!focusEndTimeRef.current) {
      focusEndTimeRef.current = Date.now() + timeLeft * 1000;
    }

    const timer = window.setInterval(() => {
      setTimeLeft(() => {
        const nowMs = Date.now();
        const remainingSeconds = Math.max(
          0,
          Math.ceil((focusEndTimeRef.current - nowMs) / 1000)
        );

        if (remainingSeconds <= 0) {
          const linkedTask = activeTasks.find((task) => task.id === selectedTaskId);

          focusEndTimeRef.current = null;
          setFocusRunning(false);
          const session = {
            taskId: selectedTaskId || "",
            taskTitle: linkedTask?.title || "Independent focus block",
            minutes: focusMinutes,
            finishedAt: new Date().toISOString(),
          };
          saveSession(session).then((saved) => {
            if (saved) {
              setSessions((existing) => [saved, ...existing].slice(0, 14));
            }
          });
          setFlashMessage("Session finished. That was clean work.");
          return focusMinutes * 60;
        }

        return remainingSeconds;
      });
    }, 250);

    return () => window.clearInterval(timer);
  }, [focusRunning, focusMinutes, selectedTaskId, activeTasks, timeLeft]);

  useEffect(() => {
    if (!flashMessage) return undefined;

    const timeout = window.setTimeout(() => {
      setFlashMessage("");
    }, 3200);

    return () => window.clearTimeout(timeout);
  }, [flashMessage]);

  const subjectOptions = Array.from(
    new Set([
      "Mathematics",
      "Physics",
      "Chemistry",
      "Biology",
      "History",
      "English",
      ...tasks.map((task) => task.subject),
    ])
  )
    .filter(Boolean)
    .sort();

  const filteredTasks = [...tasks]
    .filter((task) => {
      const searchArea =
        `${task.title} ${task.subject} ${task.topic} ${task.notes} ${task.tags.join(" ")} ${task.attachments.map((file) => file.name).join(" ")}`
          .toLowerCase()
          .trim();

      const matchesSearch = searchArea.includes(filters.search.toLowerCase().trim());
      const matchesPriority =
        filters.priority === "all" ? true : task.priority === filters.priority;
      const matchesStatus =
        filters.status === "all" ? true : task.status === filters.status;
      const matchesSubject =
        filters.subject === "all" ? true : task.subject === filters.subject;
      const matchesEnergy =
        filters.energy === "all" ? true : task.energy === filters.energy;

      return (
        matchesSearch &&
        matchesPriority &&
        matchesStatus &&
        matchesSubject &&
        matchesEnergy
      );
    })
    .sort(sortTasks);

  const weeklyColumns = DAY_NAMES.map((day) => ({
    day,
    tasks: filteredTasks.filter((task) => task.studyDay === day).sort(sortTasks),
  }));

  const dashboardWeek = DAY_NAMES.map((day) => ({
    day,
    tasks: tasks.filter((task) => task.studyDay === day),
  }));

  const subjectBreakdown = Object.entries(
    tasks.reduce((accumulator, task) => {
      accumulator[task.subject] =
        (accumulator[task.subject] || 0) + Number(task.minutes || 0);
      return accumulator;
    }, {})
  )
    .map(([subject, minutes]) => ({
      subject,
      minutes,
      hours: Number((minutes / 60).toFixed(1)),
    }))
    .sort((left, right) => right.minutes - left.minutes);

  const priorityBreakdown = PRIORITIES.map((priority) => ({
    priority,
    count: tasks.filter((task) => task.priority === priority).length,
  }));

  const upcomingTasks = [...activeTasks].sort(sortTasks).slice(0, 5);
  const totalMinutes = tasks.reduce(
    (total, task) => total + Number(task.minutes || 0),
    0
  );
  const plannedHours = Number((totalMinutes / 60).toFixed(1));
  const completionRate = tasks.length
    ? Math.round((completedTasks.length / tasks.length) * 100)
    : 0;
  const focusProgress = Math.max(
    0,
    Math.min(100, ((focusMinutes * 60 - timeLeft) / (focusMinutes * 60)) * 100)
  );
  const totalSessionMinutes = sessions.reduce(
    (total, session) => total + Number(session.minutes || 0),
    0
  );
  const focusHoursDone = Number((totalSessionMinutes / 60).toFixed(1));
  const sessionsThisWeek = sessions.filter((session) => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return new Date(session.finishedAt) >= sevenDaysAgo;
  }).length;
  const consistencyScore = Math.min(100, sessionsThisWeek * 14);
  const strongestSubject = subjectBreakdown[0]?.subject || "Not enough data yet";
  const selectedFocusTask =
    activeTasks.find((task) => task.id === selectedTaskId) || null;

  const dailyNote = overdueTasks.length
    ? `${overdueTasks.length} overdue task${overdueTasks.length > 1 ? "s" : ""}. Rescue those first.`
    : completionRate < 45
      ? "Momentum is low. Smaller high-quality sprints will feel better than giant sessions."
      : `Strong pace. ${strongestSubject} is carrying the heaviest load right now.`;

  const recommendations = [
    overdueTasks.length
      ? {
          title: "Recover pressure fast",
          text: `Pull ${Math.min(
            overdueTasks.length,
            2
          )} overdue tasks into the first two deep-work blocks tomorrow.`,
          tone: "warm",
        }
      : {
          title: "No overdue drag",
          text: "You have room to push harder without the week collapsing under missed targets.",
          tone: "mint",
        },
    completionRate < 50
      ? {
          title: "Fix execution rhythm",
          text: "Your plan is heavier than your completion pace. Use 25 to 45 minute bursts before going long.",
          tone: "pink",
        }
      : {
          title: "Protect the streak",
          text: "Completion is healthy. Keep your best hours protected for your highest-priority subjects.",
          tone: "cyan",
        },
    subjectBreakdown.length > 1 &&
    subjectBreakdown[0].minutes > subjectBreakdown[1].minutes * 1.7
      ? {
          title: "Rebalance subjects",
          text: `${subjectBreakdown[0].subject} is dominating your schedule. Spread the load before fatigue makes the week ugly.`,
          tone: "warm",
        }
      : {
          title: "Balanced study mix",
          text: "Your subjects are not wildly lopsided. That usually means retention holds up better.",
          tone: "mint",
        },
  ];

  function resetForm() {
    setEditingId("");
    setForm(makeBlankForm());
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleFormChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleFilterChange(event) {
    const { name, value } = event.target;
    setFilters((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleFileImport(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    try {
      if (form.attachments.length + files.length > MAX_ATTACHMENTS) {
        throw new Error(`Only ${MAX_ATTACHMENTS} files can be attached to one task.`);
      }

      const parsedFiles = [];

      for (const file of files) {
        if (!isSupportedFile(file)) {
          throw new Error(`Unsupported file: ${file.name}. Use PDF, PNG, DOC, or DOCX.`);
        }

        if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
          throw new Error(`${file.name} is too large. Keep each file under ${MAX_FILE_SIZE_MB} MB.`);
        }

        const dataUrl = await readFileAsDataUrl(file);

        parsedFiles.push({
          id: createId(),
          name: file.name,
          type: file.type || "",
          size: file.size,
          kind: getAttachmentKind(file.type || "", file.name),
          dataUrl,
        });
      }

      setForm((current) => ({
        ...current,
        attachments: [...current.attachments, ...parsedFiles],
      }));

      setFlashMessage(
        `${parsedFiles.length} file${parsedFiles.length > 1 ? "s" : ""} imported successfully.`
      );
    } catch (error) {
      setFlashMessage(error.message || "Unable to import the selected file.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleRemoveDraftAttachment(id) {
    setForm((current) => ({
      ...current,
      attachments: current.attachments.filter((item) => item.id !== id),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const nextTask = normalizeTask(
      {
        id: editingId || createId(),
        title: form.title.trim(),
        subject: form.subject.trim() || "General",
        topic: form.topic.trim(),
        dueDate: form.dueDate,
        priority: form.priority,
        status: form.status,
        minutes: form.minutes,
        energy: form.energy,
        mode: form.mode,
        studyDay: form.studyDay,
        notes: form.notes.trim(),
        tags: parseTags(form.tags),
        attachments: form.attachments,
        createdAt: editingId
          ? tasks.find((task) => task.id === editingId)?.createdAt || new Date().toISOString()
          : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      0
    );

    if (!nextTask.title) {
      setFlashMessage("Task title is required.");
      return;
    }

    const isEditing = Boolean(editingId);
    setTasks((current) =>
      isEditing
        ? current.map((task) => (task.id === editingId ? nextTask : task))
        : [nextTask, ...current]
    );

    try {
      const savedTask = await saveTask(nextTask, isEditing);
      setTasks((current) =>
        isEditing
          ? current.map((task) => (task.id === editingId ? savedTask : task))
          : [savedTask, ...current]
      );
      setFlashMessage(
        isEditing
          ? "Task updated successfully."
          : "Task created successfully."
      );
    } catch {
      setFlashMessage(
        isEditing
          ? "Task updated locally. Server unavailable."
          : "Task saved locally. Server unavailable."
      );
    }

    resetForm();
  }

  function handleEdit(task) {
    setEditingId(task.id);
    setForm({
      title: task.title,
      subject: task.subject,
      topic: task.topic,
      dueDate: task.dueDate,
      priority: task.priority,
      status: task.status,
      minutes: task.minutes,
      energy: task.energy,
      mode: task.mode,
      studyDay: task.studyDay,
      notes: task.notes,
      tags: task.tags.join(", "),
      attachments: task.attachments || [],
    });

    if (typeof window !== "undefined") {
      window.location.hash = "/planner";
      window.setTimeout(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }, 50);
    }
  }

  async function handleDelete(id) {
    const task = tasks.find((item) => item.id === id);
    const ok = typeof window === "undefined"
      ? true
      : window.confirm(`Delete "${task?.title || "this task"}"?`);

    if (!ok) return;

    setTasks((current) => current.filter((taskItem) => taskItem.id !== id));
    if (selectedTaskId === id) setSelectedTaskId("");
    if (editingId === id) resetForm();

    try {
      await deleteTaskAPI(id);
      setFlashMessage("Task removed.");
    } catch {
      setFlashMessage("Task removed locally. Server unavailable.");
    }
  }

  async function handleToggle(id) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;

    const updatedTask = {
      ...task,
      status: task.status === "completed" ? "scheduled" : "completed",
      updatedAt: new Date().toISOString(),
    };

    setTasks((current) =>
      current.map((t) => (t.id === id ? updatedTask : t))
    );

    if (task.status !== "completed" && selectedTaskId === id) {
      setSelectedTaskId("");
    }

    try {
      await saveTask(updatedTask, true);
      setFlashMessage("Task status updated.");
    } catch {
      setFlashMessage("Task status updated locally. Server unavailable.");
    }
  }

  async function handleClone(task) {
    const clone = normalizeTask(
      {
        ...task,
        id: createId(),
        title: `${task.title} copy`,
        status: "scheduled",
        dueDate: addDaysISO(3),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      0
    );

    setTasks((current) => [clone, ...current]);

    try {
      const savedClone = await saveTask(clone);
      setTasks((current) => [savedClone, ...current.filter((item) => item.id !== clone.id)]);
      setFlashMessage("Task cloned successfully.");
    } catch {
      setFlashMessage("Task cloned locally. Server unavailable.");
    }
  }

  function handleFocusMinutesChange(e) {
    const newMinutes = Number(e.target.value) || 25;
    if (!focusRunning) {
      setFocusMinutes(newMinutes);
      setTimeLeft(newMinutes * 60);
      focusEndTimeRef.current = null;
    }
  }

  function handleResetTimer() {
    setFocusRunning(false);
    setTimeLeft(focusMinutes * 60);
    focusEndTimeRef.current = null;
  }

  function handleToggleRun() {
    if (focusRunning) {
      focusEndTimeRef.current = null;
      setFocusRunning(false);
      return;
    }

    setFocusRunning(true);
  }

  function clearFilters() {
    setFilters({
      search: "",
      priority: "all",
      status: "all",
      subject: "all",
      energy: "all",
    });
  }

  const pageTitleMap = {
    "/": "Dashboard",
    "/planner": "Planner",
    "/focus": "Focus Room",
    "/insights": "Insights",
  };

  // eslint-disable-next-line no-useless-assignment
  let pageView = null;

  if (route === "/planner") {
    pageView = (
      <PlannerPage
        editingId={editingId}
        fileInputRef={fileInputRef}
        filters={filters}
        form={form}
        onClearFilters={clearFilters}
        onClone={handleClone}
        onDelete={handleDelete}
        onEdit={handleEdit}
        onFieldChange={handleFormChange}
        onFileImport={handleFileImport}
        onFilterChange={handleFilterChange}
        onRemoveDraftAttachment={handleRemoveDraftAttachment}
        onReset={resetForm}
        onSubmit={handleSubmit}
        onToggle={handleToggle}
        subjectOptions={subjectOptions}
        tasks={filteredTasks}
        totalVisibleMinutes={filteredTasks.reduce(
          (total, task) => total + Number(task.minutes || 0),
          0
        )}
        weeklyColumns={weeklyColumns}
      />
    );
  } else if (route === "/focus") {
    pageView = (
      <FocusPage
        activeTasks={[...activeTasks].sort(sortTasks)}
        focusMinutes={focusMinutes}
        focusProgress={focusProgress}
        focusRunning={focusRunning}
        onFocusMinutesChange={handleFocusMinutesChange}
        onResetTimer={handleResetTimer}
        onSelectTask={setSelectedTaskId}
        onToggleRun={handleToggleRun}
        selectedFocusTask={selectedFocusTask}
        selectedTaskId={selectedTaskId}
        sessions={sessions}
        timeLeft={timeLeft}
        totalSessionMinutes={totalSessionMinutes}
      />
    );
  } else if (route === "/insights") {
    pageView = (
      <InsightsPage
        completionRate={completionRate}
        consistencyScore={consistencyScore}
        focusHoursDone={focusHoursDone}
        overdueTasks={overdueTasks}
        priorityBreakdown={priorityBreakdown}
        recommendations={recommendations}
        subjectBreakdown={subjectBreakdown}
      />
    );
  } else {
    pageView = (
      <DashboardPage
        completionRate={completionRate}
        consistentSessions={sessionsThisWeek}
        plannedHours={plannedHours}
        rotatingLine={ROTATING_LINES[rotatingLineIndex]}
        strongestSubject={strongestSubject}
        subjectBreakdown={subjectBreakdown}
        tasks={tasks}
        upcomingTasks={upcomingTasks}
        weeklyColumns={dashboardWeek}
      />
    );
  }

  return (
    <div className="shell">
      <div className="shell__mesh" />
      <div className="aura aura--one" />
      <div className="aura aura--two" />
      <div className="aura aura--three" />

      <aside className="sidebar">
        <div className="brand">
          <div className="brand__mark">
            <span />
          </div>

          <div className="brand__copy">
            <span className="eyebrow">Smart Study Planner</span>
            <h1 className="brand__title">Build a study system that looks lethal.</h1>
          </div>
        </div>

        <p className="sidebar__lead">{ROTATING_LINES[rotatingLineIndex]}</p>

        <nav className="sidebar__nav">
          {NAV_ITEMS.map((item) => (
            <a
              className={`nav-item ${route === item.route ? "nav-item--active" : ""}`}
              href={`#${item.route}`}
              key={item.route}
            >
              <span className="nav-item__number">{item.number}</span>
              <div className="nav-item__text">
                <strong className="nav-item__label">{item.label}</strong>
                <span className="nav-item__meta">{item.meta}</span>
              </div>
            </a>
          ))}
        </nav>

        <div className="sidebar__snapshot">
          <span className="eyebrow">Live Snapshot</span>
          <strong>{activeTasks.length} active tasks</strong>
          <p>
            {overdueTasks.length
              ? `${overdueTasks.length} overdue tasks are dragging your momentum.`
              : "No overdue pressure right now. Push harder while the board is clean."}
          </p>

          <div className="snapshot__grid">
            <div className="snapshot__tile">
              <span>Completion</span>
              <strong>{completionRate}%</strong>
            </div>
            <div className="snapshot__tile">
              <span>Hours planned</span>
              <strong>{plannedHours}h</strong>
            </div>
            <div className="snapshot__tile">
              <span>Top subject</span>
              <strong>{strongestSubject}</strong>
            </div>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar__copy">
            <span className="eyebrow">Today</span>
            <h2 className="topbar__title">{pageTitleMap[route]}</h2>
            <p className="topbar__text">{dailyNote}</p>
          </div>

          <div className="topbar__actions">
            <div className="clock-pill">
              <span>
                {formatDate(todayKey, {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
              <strong>{formatClock(now)}</strong>
            </div>

            <a className="button button--primary" href="#/planner">
              New Sprint
            </a>
            <a className="button button--ghost" href="#/focus">
              Focus Now
            </a>
          </div>
        </header>

        {flashMessage ? <div className="flash-banner">{flashMessage}</div> : null}

        <div className="page">{pageView}</div>
      </main>
    </div>
  );
}

function DashboardPage({
  completionRate,
  consistentSessions,
  plannedHours,
  rotatingLine,
  strongestSubject,
  subjectBreakdown,
  tasks,
  upcomingTasks,
  weeklyColumns,
}) {
  const maxHours = subjectBreakdown[0]?.hours || 1;
  const totalFiles = tasks.reduce(
    (total, task) => total + (task.attachments?.length || 0),
    0
  );

  return (
    <>
      <section className="hero">
        <div className="panel hero__copy">
          <span className="eyebrow">Command Center</span>
          <h3 className="hero__headline">
            Make your planner feel like a{" "}
            <span className="gradient-text">high-end control room.</span>
          </h3>
          <p className="hero__text">
            This version is built to look expensive and feel intentional: layered
            gradients, floating 3D motion, strong hierarchy, multi-view navigation,
            serious planner logic, attachments support, and a focus mode that does
            not look childish.
          </p>

          <div className="hero__actions">
            <a className="button button--primary" href="#/planner">
              Build the Week
            </a>
            <a className="button button--ghost" href="#/focus">
              Enter Focus Room
            </a>
          </div>

          <div className="hero__stats">
            <MetricCard
              kicker="Completion"
              label="Current execution rate"
              tone="cyan"
              value={`${completionRate}%`}
            />
            <MetricCard
              kicker="Focus Planned"
              label="Hours currently loaded"
              tone="amber"
              value={`${plannedHours}h`}
            />
            <MetricCard
              kicker="Weekly Sessions"
              label="Focus sessions in the last 7 days"
              tone="mint"
              value={consistentSessions}
            />
          </div>
        </div>

        <div className="panel hero__visual">
          <div className="stage">
            <div className="stage__ring" />
            <div className="stage__ring stage__ring--two" />
            <div className="stage__ring stage__ring--three" />

            <div className="stage__core">
              <span className="stage__core-small">Top Subject</span>
              <strong>{strongestSubject}</strong>
            </div>

            <div className="hero-tag hero-tag--a">Deep Work</div>
            <div className="hero-tag hero-tag--b">Flow State</div>
            <div className="hero-tag hero-tag--c">Recovery</div>
          </div>

          <div className="hero__quote">
            <span className="eyebrow">Pulse</span>
            <p>{rotatingLine}</p>
          </div>
        </div>
      </section>

      <section className="dashboard-grid">
        <div className="panel">
          <SectionTitle
            kicker="Spotlight Queue"
            text="Closest, heaviest, and most pressure-sensitive tasks."
            title="What should hit your desk next"
          />

          <div className="queue-list">
            {upcomingTasks.length ? (
              upcomingTasks.map((task) => (
                <div className="queue-item" key={task.id}>
                  <div className="queue-item__copy">
                    <strong className="queue-item__title">{task.title}</strong>
                    <span className="queue-item__meta">
                      {task.subject} | {task.topic || "General study"} | {task.minutes} min
                    </span>
                  </div>
                  <span className={`pill pill--${task.priority}`}>
                    {humanizeDue(task.dueDate)}
                  </span>
                </div>
              ))
            ) : (
              <EmptyState
                compact
                text="Jump into the planner and create a serious workload."
                title="No active tasks."
              />
            )}
          </div>
        </div>

        <div className="panel">
          <SectionTitle
            kicker="Weekly Pressure"
            text="A quick view of how packed each day looks."
            title="Study load across the week"
          />

          <div className="week-strip">
            {weeklyColumns.map((day) => {
              const intensity = Math.min(100, day.tasks.length * 24);

              return (
                <div className="day-tile" key={day.day}>
                  <strong>{day.day.slice(0, 3)}</strong>
                  <span>{day.tasks.length} tasks</span>
                  <div className="day-tile__bar">
                    <span
                      className="day-tile__bar-fill"
                      style={{ width: `${intensity}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="dashboard-grid">
        <div className="panel">
          <SectionTitle
            kicker="Subject Load"
            text="The strongest visual indicator of your academic weight."
            title="Where your hours are actually going"
          />

          <div className="bar-list">
            {subjectBreakdown.length ? (
              subjectBreakdown.map((entry) => (
                <BarRow
                  key={entry.subject}
                  label={entry.subject}
                  tone="cool"
                  valueLabel={`${entry.hours}h`}
                  width={`${(entry.hours / maxHours) * 100}%`}
                />
              ))
            ) : (
              <EmptyState
                compact
                text="Create tasks in the planner and this section will wake up."
                title="No subject breakdown yet."
              />
            )}
          </div>
        </div>

        <div className="panel">
          <SectionTitle
            kicker="Planner Volume"
            text="Not a plain todo. Not a fake minimal dashboard."
            title="What makes the project feel complete"
          />

          <div className="feature-grid">
            <MetricCard
              kicker="Total Tasks"
              label="Across all subjects and modes"
              tone="cyan"
              value={tasks.length}
            />
            <MetricCard
              kicker="Attached Files"
              label="PDF, PNG, DOC, DOCX linked into tasks"
              tone="pink"
              value={totalFiles}
            />
            <MetricCard
              kicker="Deep Work Tasks"
              label="Sessions that need your sharpest brain"
              tone="amber"
              value={tasks.filter((task) => task.energy === "deep").length}
            />
            <MetricCard
              kicker="Completed"
              label="Tasks already closed out"
              tone="mint"
              value={tasks.filter((task) => task.status === "completed").length}
            />
          </div>
        </div>
      </section>
    </>
  );
}

function PlannerPage({
  editingId,
  fileInputRef,
  filters,
  form,
  onClearFilters,
  onClone,
  onDelete,
  onEdit,
  onFieldChange,
  onFileImport,
  onFilterChange,
  onRemoveDraftAttachment,
  onReset,
  onSubmit,
  onToggle,
  subjectOptions,
  tasks,
  totalVisibleMinutes,
  weeklyColumns,
}) {
  return (
    <>
      <section className="planner-layout">
        <form className="panel form-panel" onSubmit={onSubmit}>
          <SectionTitle
            action={
              editingId ? (
                <button className="button button--ghost" onClick={onReset} type="button">
                  Cancel Edit
                </button>
              ) : null
            }
            kicker="Task Builder"
            text="Now supports notes plus file imports from your PC."
            title={editingId ? "Refine the task" : "Create a brutal-looking study sprint"}
          />

          <div className="form-grid">
            <label className="field field--wide">
              <span>Task title</span>
              <input
                name="title"
                onChange={onFieldChange}
                placeholder="Finish calculus pyq sprint"
                required
                value={form.title}
              />
            </label>

            <label className="field">
              <span>Subject</span>
              <input
                name="subject"
                onChange={onFieldChange}
                placeholder="Mathematics"
                value={form.subject}
              />
            </label>

            <label className="field">
              <span>Topic</span>
              <input
                name="topic"
                onChange={onFieldChange}
                placeholder="Application of Derivatives"
                value={form.topic}
              />
            </label>

            <label className="field">
              <span>Due date</span>
              <input
                name="dueDate"
                onChange={onFieldChange}
                type="date"
                value={form.dueDate}
              />
            </label>

            <label className="field">
              <span>Study day</span>
              <select name="studyDay" onChange={onFieldChange} value={form.studyDay}>
                {DAY_NAMES.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Minutes</span>
              <input
                min="15"
                name="minutes"
                onChange={onFieldChange}
                step="5"
                type="number"
                value={form.minutes}
              />
            </label>

            <label className="field">
              <span>Priority</span>
              <select name="priority" onChange={onFieldChange} value={form.priority}>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>

            <label className="field">
              <span>Status</span>
              <select name="status" onChange={onFieldChange} value={form.status}>
                <option value="scheduled">Scheduled</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </label>

            <label className="field">
              <span>Energy profile</span>
              <select name="energy" onChange={onFieldChange} value={form.energy}>
                <option value="deep">Deep</option>
                <option value="balanced">Balanced</option>
                <option value="light">Light</option>
              </select>
            </label>

            <label className="field">
              <span>Study mode</span>
              <select name="mode" onChange={onFieldChange} value={form.mode}>
                <option value="sprint">Sprint</option>
                <option value="flow">Flow</option>
                <option value="review">Review</option>
              </select>
            </label>

            <label className="field field--wide">
              <span>Tags</span>
              <input
                name="tags"
                onChange={onFieldChange}
                placeholder="revision, formulas, pyq"
                value={form.tags}
              />
            </label>

            <label className="field field--wide">
              <span>Notes</span>
              <textarea
                name="notes"
                onChange={onFieldChange}
                placeholder="Add outcome targets, question count, warnings, or recovery plan."
                value={form.notes}
              />
            </label>

            <label className="field field--wide">
              <span>Import files from PC</span>
              <input
                accept={FILE_ACCEPT}
                multiple
                onChange={onFileImport}
                ref={fileInputRef}
                type="file"
              />
              <small style={{ color: "var(--muted)" }}>
                Supported: PDF, PNG, DOC, DOCX | Max {MAX_ATTACHMENTS} files | Max {MAX_FILE_SIZE_MB} MB each
              </small>
            </label>
          </div>

          <AttachmentGallery
            attachments={form.attachments}
            editable
            onRemove={onRemoveDraftAttachment}
          />

          <div className="form-actions">
            <button className="button button--primary" type="submit">
              {editingId ? "Update Task" : "Create Task"}
            </button>
            <button className="button button--ghost" onClick={onReset} type="button">
              Reset
            </button>
          </div>
        </form>

        <div className="stack">
          <div className="panel">
            <SectionTitle
              action={
                <button className="button button--ghost" onClick={onClearFilters} type="button">
                  Clear
                </button>
              }
              kicker="Filters"
              text="Search, filter, and strip away noise."
              title="Control the planner view"
            />

            <div className="form-grid">
              <label className="field field--wide">
                <span>Search</span>
                <input
                  name="search"
                  onChange={onFilterChange}
                  placeholder="Search title, subject, topic, tags, notes, file names"
                  value={filters.search}
                />
              </label>

              <label className="field">
                <span>Priority</span>
                <select name="priority" onChange={onFilterChange} value={filters.priority}>
                  <option value="all">All</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </label>

              <label className="field">
                <span>Status</span>
                <select name="status" onChange={onFilterChange} value={filters.status}>
                  <option value="all">All</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </label>

              <label className="field">
                <span>Subject</span>
                <select name="subject" onChange={onFilterChange} value={filters.subject}>
                  <option value="all">All</option>
                  {subjectOptions.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Energy</span>
                <select name="energy" onChange={onFilterChange} value={filters.energy}>
                  <option value="all">All</option>
                  <option value="deep">Deep</option>
                  <option value="balanced">Balanced</option>
                  <option value="light">Light</option>
                </select>
              </label>
            </div>

            <div className="feature-grid feature-grid--tight">
              <MetricCard
                kicker="Visible Tasks"
                label="Filtered task count"
                tone="cyan"
                value={tasks.length}
              />
              <MetricCard
                kicker="Visible Hours"
                label="Currently visible workload"
                tone="amber"
                value={`${(totalVisibleMinutes / 60).toFixed(1)}h`}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="panel">
        <SectionTitle
          kicker="Task Matrix"
          text="Polished cards, strong hierarchy, real controls."
          title="Your study engine"
        />

        {tasks.length ? (
          <div className="task-grid">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                onClone={onClone}
                onDelete={onDelete}
                onEdit={onEdit}
                onToggle={onToggle}
                task={task}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            text="Widen the filters or create a fresh task above."
            title="No tasks match the current filters."
          />
        )}
      </section>

      <section className="panel">
        <SectionTitle
          kicker="Weekly Architecture"
          text="A weekly schedule view instantly makes the project look more serious."
          title="Make it feel like a real planner board"
        />

        <div className="week-board">
          {weeklyColumns.map((column) => (
            <div className="week-column" key={column.day}>
              <div className="week-column__header">
                <strong>{column.day}</strong>
                <span>{column.tasks.length}</span>
              </div>

              <div className="week-column__body">
                {column.tasks.length ? (
                  column.tasks.map((task) => (
                    <div className="mini-task" key={task.id}>
                      <strong className="mini-task__title">{task.title}</strong>
                      <span className="mini-task__meta">
                        {task.subject} | {task.minutes}m | {task.mode}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="week-column__empty">No sessions parked here.</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function FocusPage({
  activeTasks,
  focusMinutes,
  focusProgress,
  focusRunning,
  onFocusMinutesChange,
  onResetTimer,
  onSelectTask,
  onToggleRun,
  selectedFocusTask,
  selectedTaskId,
  sessions,
  timeLeft,
  totalSessionMinutes,
}) {
  return (
    <>
      <section className="panel">
        <SectionTitle
          kicker="Focus System"
          text="Timer presets, immersive visual weight, and clean session tracking."
          title="Execution mode should feel deliberate and dangerous"
        />
      </section>

      <section className="focus-layout">
        <div className="panel">
          <SectionTitle
            kicker="Focus Room"
            text="Choose a task, set the mood, and stop negotiating with yourself."
            title="Lock in for one clean session"
          />

          <div className="focus-panel">
            <div
              className="focus-ring"
              style={{
                "--focus-progress": `${focusProgress}%`,
                "--gold-rotation": `${Math.min(360, Math.max(0, focusProgress * 3.6))}deg`,
                "--gold-opacity": `${(1 - Math.min(1, focusProgress / 100)) * 0.85 + 0.15}`,
              }}
            >
              <div className="focus-ring__orbital" />
              <div className="focus-ring__progress" />
              <div className="focus-ring__inner">
                <span className="focus-ring__caption">Focus Clock</span>
                <strong className="focus-ring__time">{formatTimer(timeLeft)}</strong>
                <small className="focus-ring__task">
                  {selectedFocusTask
                    ? selectedFocusTask.title
                    : "Independent focus block"}
                </small>
              </div>
            </div>

            <div className="focus-controls">
              <label className="field">
                <span>Focus Duration (minutes)</span>
                <input
                  type="number"
                  min="1"
                  max="300"
                  value={focusMinutes}
                  onChange={onFocusMinutesChange}
                  disabled={focusRunning}
                  placeholder="Enter minutes"
                />
              </label>

              <label className="field">
                <span>Attach task</span>
                <select
                  onChange={(event) => onSelectTask(event.target.value)}
                  value={selectedTaskId}
                >
                  <option value="">Independent focus block</option>
                  {activeTasks.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.title}
                    </option>
                  ))}
                </select>
              </label>

              <div className="form-actions">
                <button className="button button--primary" onClick={onToggleRun} type="button">
                  {focusRunning ? "Pause Session" : "Start Session"}
                </button>
                <button className="button button--ghost" onClick={onResetTimer} type="button">
                  Reset
                </button>
              </div>

              <div className="feature-grid feature-grid--tight">
                <MetricCard
                  kicker="Sessions Logged"
                  label="Stored in local memory"
                  tone="cyan"
                  value={sessions.length}
                />
                <MetricCard
                  kicker="Minutes Banked"
                  label="Total completed focus minutes"
                  tone="mint"
                  value={totalSessionMinutes}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="panel">
            <SectionTitle
              kicker="Recent Sessions"
              text="Keep a visible trail of execution."
              title="Your latest finishes"
            />

            <div className="queue-list">
              {sessions.length ? (
                sessions.slice(0, 6).map((session) => (
                  <div className="queue-item" key={session.id}>
                    <div className="queue-item__copy">
                      <strong className="queue-item__title">{session.taskTitle}</strong>
                      <span className="queue-item__meta">
                        {new Date(session.finishedAt).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <span className="pill pill--mint">{session.minutes} min</span>
                  </div>
                ))
              ) : (
                <EmptyState
                  compact
                  text="Finish one full run and the history will show up here."
                  title="No focus sessions yet."
                />
              )}
            </div>
          </div>

          <div className="panel">
            <SectionTitle
              kicker="Mode Design"
              text="The UI should suggest how to work, not just where to click."
              title="Three rhythms for different brain states"
            />

            <div className="feature-grid">
              <FeatureCard
                text="Aggressive short pressure. Best for PYQs, drills, and timed solves."
                title="Sprint"
              />
              <FeatureCard
                text="Longer cognitive immersion for concept rebuilding and problem chains."
                title="Flow"
              />
              <FeatureCard
                text="Lighter passes for notes, flashcards, diagrams, and recap loops."
                title="Review"
              />
              <FeatureCard
                text="Use your sharpest mental hours on the hardest and highest-value tasks."
                title="Deep Energy"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function InsightsPage({
  completionRate,
  consistencyScore,
  focusHoursDone,
  overdueTasks,
  priorityBreakdown,
  recommendations,
  subjectBreakdown,
}) {
  const maxSubject = subjectBreakdown[0]?.hours || 1;
  const maxPriority = Math.max(...priorityBreakdown.map((item) => item.count), 1);

  return (
    <>
      <section className="feature-grid">
        <MetricCard
          kicker="Completion Rate"
          label="How much of the plan is getting closed"
          tone="cyan"
          value={`${completionRate}%`}
        />
        <MetricCard
          kicker="Overdue Tasks"
          label="Pressure you still need to recover"
          tone="amber"
          value={overdueTasks.length}
        />
        <MetricCard
          kicker="Focus Hours Done"
          label="Execution volume already logged"
          tone="mint"
          value={`${focusHoursDone}h`}
        />
        <MetricCard
          kicker="Consistency Score"
          label="Based on recent focus session density"
          tone="pink"
          value={`${consistencyScore}%`}
        />
      </section>

      <section className="dashboard-grid">
        <div className="panel">
          <SectionTitle
            kicker="Subject Depth"
            text="A clear picture of academic weight."
            title="Hours by subject"
          />

          <div className="bar-list">
            {subjectBreakdown.length ? (
              subjectBreakdown.map((entry) => (
                <BarRow
                  key={entry.subject}
                  label={entry.subject}
                  tone="cool"
                  valueLabel={`${entry.hours}h`}
                  width={`${(entry.hours / maxSubject) * 100}%`}
                />
              ))
            ) : (
              <EmptyState
                compact
                text="Create tasks across subjects and this view will come alive."
                title="No subject data yet."
              />
            )}
          </div>
        </div>

        <div className="panel">
          <SectionTitle
            kicker="Priority Pressure"
            text="See how much of your planner sits at each pressure level."
            title="Task count by urgency"
          />

          <div className="bar-list">
            {priorityBreakdown.map((entry) => (
              <BarRow
                key={entry.priority}
                label={entry.priority}
                tone="warm"
                valueLabel={`${entry.count} tasks`}
                width={`${(entry.count / maxPriority) * 100}%`}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="dashboard-grid">
        <div className="panel">
          <SectionTitle
            kicker="Recommendations"
            text="Simple decisions that improve the whole week."
            title="What the planner is telling you"
          />

          <div className="feature-grid">
            {recommendations.map((item) => (
              <FeatureCard
                key={item.title}
                text={item.text}
                title={item.title}
                tone={item.tone}
              />
            ))}
          </div>
        </div>

        <div className="panel">
          <SectionTitle
            kicker="Recovery Queue"
            text="Overdue items should be visible, not buried."
            title="Tasks that already slipped"
          />

          <div className="queue-list">
            {overdueTasks.length ? (
              overdueTasks.map((task) => (
                <div className="queue-item" key={task.id}>
                  <div className="queue-item__copy">
                    <strong className="queue-item__title">{task.title}</strong>
                    <span className="queue-item__meta">
                      {task.subject} | {task.minutes} min | {task.mode}
                    </span>
                  </div>
                  <span className={`pill pill--${task.priority}`}>
                    {humanizeDue(task.dueDate)}
                  </span>
                </div>
              ))
            ) : (
              <EmptyState
                compact
                text="That is exactly what you want to see."
                title="No overdue tasks right now."
              />
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function TaskCard({ onClone, onDelete, onEdit, onToggle, task }) {
  return (
    <article
      className={`task-card task-card--${task.priority} ${
        task.status === "completed" ? "task-card--done" : ""
      }`}
    >
      <div className="task-card__top">
        <div className="tag-row">
          <span className={`chip chip--${task.priority}`}>{task.priority}</span>
          <span className="chip chip--neutral">{task.mode}</span>
          <span className="chip chip--neutral">{task.energy}</span>
          {task.attachments?.length ? (
            <span className="chip chip--neutral">{task.attachments.length} files</span>
          ) : null}
        </div>

        <span className={`pill pill--${task.priority}`}>{humanizeDue(task.dueDate)}</span>
      </div>

      <h3 className="task-card__title">{task.title}</h3>
      <p className="task-card__topic">{task.topic || "No topic subtitle yet."}</p>

      <div className="task-card__meta">
        <div>
          <span>Subject</span>
          <strong>{task.subject}</strong>
        </div>
        <div>
          <span>Time</span>
          <strong>{task.minutes} min</strong>
        </div>
        <div>
          <span>Status</span>
          <strong>{task.status}</strong>
        </div>
      </div>

      {task.notes ? <div className="task-card__notes">{task.notes}</div> : null}

      {task.attachments?.length ? (
        <AttachmentGallery attachments={task.attachments} />
      ) : null}

      {task.tags.length ? (
        <div className="tag-row" style={{ marginTop: "16px" }}>
          {task.tags.map((tag) => (
            <span className="tag" key={tag}>
              #{tag}
            </span>
          ))}
        </div>
      ) : null}

      <div className="task-card__actions">
        <button className="button button--ghost" onClick={() => onToggle(task.id)} type="button">
          {task.status === "completed" ? "Mark Active" : "Mark Done"}
        </button>
        <button className="button button--ghost" onClick={() => onEdit(task)} type="button">
          Edit
        </button>
        <button className="button button--ghost" onClick={() => onClone(task)} type="button">
          Clone
        </button>
        <button
          className="button button--ghost button--danger"
          onClick={() => onDelete(task.id)}
          type="button"
        >
          Delete
        </button>
      </div>
    </article>
  );
}

function AttachmentGallery({ attachments, editable = false, onRemove = null }) {
  if (!attachments?.length) return null;

  return (
    <div
      style={{
        display: "grid",
        gap: "12px",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        marginTop: "18px",
      }}
    >
      {attachments.map((file) => (
        <div
          key={file.id}
          style={{
            padding: "14px",
            borderRadius: "18px",
            border: "1px solid var(--line)",
            background: "rgba(255,255,255,0.04)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <div style={{ minWidth: 0 }}>
              <strong
                style={{
                  display: "block",
                  fontFamily: '"Space Grotesk", sans-serif',
                  wordBreak: "break-word",
                }}
              >
                {file.name}
              </strong>
              <span
                style={{
                  display: "block",
                  marginTop: "6px",
                  color: "var(--muted)",
                  fontSize: "0.84rem",
                }}
              >
                {file.kind.toUpperCase()} | {formatBytes(file.size)}
              </span>
            </div>

            {editable && onRemove ? (
              <button
                className="button button--ghost button--danger"
                onClick={() => onRemove(file.id)}
                style={{ minHeight: "40px", padding: "0 14px" }}
                type="button"
              >
                Remove
              </button>
            ) : null}
          </div>

          {file.kind === "image" ? (
            <img
              alt={file.name}
              src={file.dataUrl}
              style={{
                width: "100%",
                height: "150px",
                objectFit: "cover",
                borderRadius: "14px",
                marginTop: "12px",
                border: "1px solid var(--line)",
              }}
            />
          ) : null}

          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
              marginTop: "12px",
            }}
          >
            <a
              className="button button--ghost"
              href={file.dataUrl}
              rel="noreferrer"
              style={{ minHeight: "40px", padding: "0 14px" }}
              target="_blank"
            >
              {file.kind === "image" ? "Preview" : "Open"}
            </a>
            <a
              className="button button--ghost"
              download={file.name}
              href={file.dataUrl}
              style={{ minHeight: "40px", padding: "0 14px" }}
            >
              Download
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}

function SectionTitle({ action = null, kicker, text, title }) {
  return (
    <div className="section-title">
      <div className="section-title__copy">
        <span className="eyebrow">{kicker}</span>
        <h3 className="section-title__title">{title}</h3>
        <p className="section-title__text">{text}</p>
      </div>
      {action ? <div className="section-title__action">{action}</div> : null}
    </div>
  );
}

function MetricCard({ kicker, label, tone, value }) {
  return (
    <article className={`metric-card metric-card--${tone}`}>
      <span className="metric-card__kicker">{kicker}</span>
      <strong className="metric-card__value">{value}</strong>
      <p className="metric-card__label">{label}</p>
    </article>
  );
}

function FeatureCard({ text, title, tone = "cyan" }) {
  return (
    <article className={`feature-card feature-card--${tone}`}>
      <strong>{title}</strong>
      <p>{text}</p>
    </article>
  );
}

function BarRow({ label, tone, valueLabel, width }) {
  return (
    <div className="bar-row">
      <div className="bar-row__head">
        <strong>{label}</strong>
        <span>{valueLabel}</span>
      </div>
      <div className="bar-row__track">
        <span
          className={`bar-row__fill ${
            tone === "warm" ? "bar-row__fill--warm" : "bar-row__fill--cool"
          }`}
          style={{ width }}
        />
      </div>
    </div>
  );
}

function EmptyState({ compact = false, text, title }) {
  return (
    <div className={`empty-state ${compact ? "empty-state--compact" : ""}`}>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}

export default App;
