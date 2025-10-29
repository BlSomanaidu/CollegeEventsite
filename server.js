// server.js
import express from "express";
import path from "path";
import mongoose from "mongoose";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import session from "express-session";
import cors from "cors";
import bcrypt from "bcryptjs";
import { fileURLToPath } from "url";

// ========== Fix dirname ==========
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

// ========== Middleware ==========
app.use(cors());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "innovit_secret_key",
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false },
  })
);

// ========== Static Files ==========
app.use(express.static(path.join(__dirname, "public")));

// ========== MongoDB Connection ==========
const mongoURI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/college_eventsite";

mongoose
  .connect(mongoURI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.error("❌ MongoDB Connection Error:", err));

// ===================================================
// MODELS
// ===================================================
const studentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  rollno: { type: String, required: true, unique: true },
  email: { type: String, required: true },
  department: { type: String, required: true },
  password: { type: String, required: true },
});

const adminSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  startTime: { type: Date, required: true },
  durationMinutes: { type: Number, required: true },
  questions: [
    {
      text: String,
      options: [String],
      correctIndex: Number,
    },
  ],
  resultsPublished: { type: Boolean, default: false },
});

const resultSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  studentRoll: { type: String, required: true },
  answers: [Number],
  score: Number,
  maxScore: Number,
  submittedAt: { type: Date, default: Date.now },
});

const Student = mongoose.model("Student", studentSchema);
const Admin = mongoose.model("Admin", adminSchema);
const Event = mongoose.model("Event", eventSchema);
const Result = mongoose.model("Result", resultSchema);

// ===================================================
// MIDDLEWARE HELPERS
// ===================================================
function requireAdmin(req, res, next) {
  if (req.session?.admin?.loggedIn) return next();
  return res.status(403).json({ message: "Unauthorized - admin only" });
}

function requireStudent(req, res, next) {
  if (req.session?.student) return next();
  return res.status(403).json({ message: "Unauthorized - student only" });
}

// ===================================================
// PAGE ROUTES
// ===================================================
app.get("/", (_, res) => res.sendFile(path.join(__dirname, "views", "home.html")));
app.get("/register", (_, res) => res.sendFile(path.join(__dirname, "views", "register.html")));
app.get("/login", (_, res) => res.sendFile(path.join(__dirname, "views", "login.html")));
app.get("/admin-login", (_, res) => res.sendFile(path.join(__dirname, "views", "admin-login.html")));
app.get("/admin-register", (_, res) => res.sendFile(path.join(__dirname, "views", "admin-register.html")));
app.get("/admin-dashboard", (req, res) => {
  if (req.session?.admin?.loggedIn)
    return res.sendFile(path.join(__dirname, "views", "admin-dashboard.html"));
  res.redirect("/admin-login");
});
app.get("/events", requireStudent, (_, res) => res.sendFile(path.join(__dirname, "views", "events.html")));
app.get("/events/:id", requireStudent, (_, res) => res.sendFile(path.join(__dirname, "views", "event-quiz.html")));
app.get("/my-result", requireStudent, (_, res) => res.sendFile(path.join(__dirname, "views", "my-result.html")));

// ===================================================
// STUDENT AUTH
// ===================================================
app.post("/api/register", async (req, res) => {
  try {
    const { name, rollno, email, department, password } = req.body;
    if (!name || !rollno || !email || !department || !password)
      return res.status(400).json({ message: "All fields required" });

    const existing = await Student.findOne({ rollno });
    if (existing) return res.status(400).json({ message: "Roll number already registered" });

    const hashed = await bcrypt.hash(password, 10);
    const newStudent = new Student({ name, rollno, email, department, password: hashed });
    await newStudent.save();
    res.json({ message: "Student registered successfully" });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { rollno, password } = req.body;
    const student = await Student.findOne({ rollno });
    if (!student) return res.status(401).json({ message: "Invalid credentials" });

    const match = await bcrypt.compare(password, student.password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });

    req.session.student = { id: student._id, rollno: student.rollno, name: student.name };
    res.json({ success: true });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/logout", (req, res) => req.session.destroy(() => res.json({ message: "Logged out" })));

// ===================================================
// ADMIN AUTH
// ===================================================
app.post("/api/admin/register", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: "All fields required" });

    const existing = await Admin.findOne({ username });
    if (existing) return res.status(400).json({ message: "Admin already exists" });

    const hashed = await bcrypt.hash(password, 10);
    const admin = new Admin({ username, password: hashed });
    await admin.save();
    res.json({ message: "Admin registered successfully" });
  } catch (err) {
    console.error("Admin register error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/admin/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const admin = await Admin.findOne({ username });
    if (!admin) return res.status(401).json({ message: "Invalid credentials" });

    const match = await bcrypt.compare(password, admin.password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });

    req.session.admin = { id: admin._id, username: admin.username, loggedIn: true };
    res.json({ success: true });
  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/admin/logout", (req, res) =>
  req.session.destroy(() => res.json({ message: "Admin logged out" }))
);

// ===================================================
// ADMIN EVENT MANAGEMENT
// ===================================================
app.post("/api/admin/events", requireAdmin, async (req, res) => {
  try {
    const event = new Event(req.body);
    await event.save();
    res.json({ message: "Event created successfully", event });
  } catch (err) {
    console.error("Event create error:", err);
    res.status(500).json({ message: "Error creating event" });
  }
});

app.get("/api/admin/events", requireAdmin, async (_, res) => {
  const events = await Event.find().sort({ startTime: -1 });
  res.json(events);
});

app.delete("/api/admin/events/:id", requireAdmin, async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    await Result.deleteMany({ eventId: req.params.id });
    res.json({ message: "Event and its results deleted" });
  } catch (err) {
    console.error("Delete event error:", err);
    res.status(500).json({ message: "Error deleting event" });
  }
});

app.post("/api/admin/events/:id/publish-results", requireAdmin, async (req, res) => {
  const { publish } = req.body;
  const event = await Event.findByIdAndUpdate(
    req.params.id,
    { resultsPublished: !!publish },
    { new: true }
  );
  if (!event) return res.status(404).json({ message: "Event not found" });
  res.json({ message: `Results ${publish ? "published" : "unpublished"}`, event });
});

// ✅ Show all registered students for admin “Manage Students”
app.get("/api/admin/students", requireAdmin, async (_, res) => {
  try {
    const students = await Student.find().select("name rollno email department");
    res.json(students);
  } catch (err) {
    console.error("Fetch students error:", err);
    res.status(500).json({ message: "Error fetching students" });
  }
});

// ===================================================
// STUDENT QUIZ & RESULT SYSTEM
// ===================================================
app.get("/api/events", async (_, res) => {
  const events = await Event.find()
    .select("title description startTime durationMinutes")
    .sort({ startTime: 1 });
  res.json(events);
});

app.get("/api/events/:id", async (req, res) => {
  try {
    const ev = await Event.findById(req.params.id);
    if (!ev) return res.status(404).json({ message: "Event not found" });

    const now = new Date();
    const start = new Date(ev.startTime);
    const end = new Date(start.getTime() + ev.durationMinutes * 60000);
    const allowed = now >= start && now <= end;

    res.json({
      title: ev.title,
      allowed,
      durationMinutes: ev.durationMinutes,
    });
  } catch (err) {
    console.error("Event fetch error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.get("/api/events/:id/questions", requireStudent, async (req, res) => {
  const ev = await Event.findById(req.params.id);
  if (!ev) return res.status(404).json({ message: "Event not found" });

  const now = new Date();
  const start = new Date(ev.startTime);
  const end = new Date(start.getTime() + ev.durationMinutes * 60000);
  if (now < start) return res.status(403).json({ message: "Event not started" });
  if (now > end) return res.status(403).json({ message: "Event ended" });

  const questions = ev.questions.map((q, i) => ({
    id: i,
    text: q.text,
    options: q.options,
  }));

  res.json({ title: ev.title, questions, durationMinutes: ev.durationMinutes });
});

app.post("/api/events/:id/submit", requireStudent, async (req, res) => {
  const { answers } = req.body;
  const ev = await Event.findById(req.params.id);
  if (!ev) return res.status(404).json({ message: "Event not found" });

  let score = 0;
  ev.questions.forEach((q, i) => {
    if (answers[i] === q.correctIndex) score++;
  });

  await Result.findOneAndUpdate(
    { eventId: ev._id, studentRoll: req.session.student.rollno },
    { answers, score, maxScore: ev.questions.length, submittedAt: new Date() },
    { upsert: true, new: true }
  );

  res.json({ message: "Quiz submitted", score, maxScore: ev.questions.length });
});

app.get("/api/my-result/:eventId", requireStudent, async (req, res) => {
  const { eventId } = req.params;
  const studentRoll = req.session.student.rollno;

  const event = await Event.findById(eventId);
  if (!event) return res.status(404).json({ message: "Event not found" });

  if (!event.resultsPublished)
    return res.status(403).json({ message: "Results not yet published" });

  const allResults = await Result.find({ eventId }).sort({ score: -1, submittedAt: 1 }).lean();
  const myResult = allResults.find((r) => r.studentRoll === studentRoll);
  if (!myResult) return res.status(404).json({ message: "You didn’t submit this quiz" });

  const rank = allResults.findIndex((r) => r.studentRoll === studentRoll) + 1;

  res.json({
    eventTitle: event.title,
    score: myResult.score,
    maxScore: myResult.maxScore,
    rank,
    totalParticipants: allResults.length,
  });
});

app.get("/api/results/:eventId", requireAdmin, async (req, res) => {
  const event = await Event.findById(req.params.eventId);
  if (!event) return res.status(404).json({ message: "Event not found" });

  const results = await Result.find({ eventId: event._id }).sort({ score: -1, submittedAt: 1 });
  res.json({ eventTitle: event.title, results });
});

// ===================================================
// START SERVER
// ===================================================
app.listen(PORT, () =>
  console.log(`✅ Server running on: http://localhost:${PORT}`)
);
