// server.js
import express from "express";
import path from "path";
import mongoose from "mongoose";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import session from "express-session";
import cors from "cors";
import bcrypt from "bcryptjs";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

// ===== Middleware =====
app.use(cors());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "innovit_secret_key",
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }, // true only for HTTPS
  })
);

// ===== Static Files =====
app.use(express.static(path.join(process.cwd(), "public")));

// ===== MongoDB Connection =====
mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/college_eventsite", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.error("❌ MongoDB Connection Error:", err));

// =========================
// 🧍 Student Schema & Model
// =========================
const studentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  rollno: { type: String, required: true, unique: true },
  email: { type: String, required: true },
  department: { type: String, required: true },
  password: { type: String, required: true },
  eventDate: { type: String, default: "" },
});
const Student = mongoose.model("Student", studentSchema);

// ========================
// 👨‍💼 Admin Schema & Model
// ========================
const adminSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true }, // hashed
});
const Admin = mongoose.model("Admin", adminSchema);

// ========================
// 🎯 Event Schema & Model
// ========================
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
});
const Event = mongoose.model("Event", eventSchema);

// ========================
// 🏁 Result Schema & Model
// ========================
const resultSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  studentRoll: { type: String, required: true },
  answers: [Number],
  score: Number,
  maxScore: Number,
  submittedAt: { type: Date, default: Date.now },
});
const Result = mongoose.model("Result", resultSchema);

// ======================
// 🌐 Serve HTML Pages
// ======================
app.get("/", (req, res) =>
  res.sendFile(path.join(process.cwd(), "views", "home.html"))
);
app.get("/register", (req, res) =>
  res.sendFile(path.join(process.cwd(), "views", "register.html"))
);
app.get("/login", (req, res) =>
  res.sendFile(path.join(process.cwd(), "views", "login.html"))
);
app.get("/admin-login", (req, res) =>
  res.sendFile(path.join(process.cwd(), "views", "admin-login.html"))
);
app.get("/admin-register", (req, res) =>
  res.sendFile(path.join(process.cwd(), "views", "admin-register.html"))
);
app.get("/admin-dashboard", (req, res) => {
  if (req.session.admin && req.session.admin.loggedIn) {
    return res.sendFile(path.join(process.cwd(), "views", "admin-dashboard.html"));
  }
  res.redirect("/admin-login");
});

// ===== Event Pages =====
app.get("/events", (req, res) => {
  if (!req.session.student) return res.redirect("/login");
  res.sendFile(path.join(process.cwd(), "views", "events.html"));
});

app.get("/events/:id", (req, res) => {
  if (!req.session.student) return res.redirect("/login");
  res.sendFile(path.join(process.cwd(), "views", "event-quiz.html"));
});

// ======================
// 🔐 Student Auth Routes
// ======================

// 🧾 Student Registration
app.post("/api/register", async (req, res) => {
  try {
    const { name, rollno, email, department, password } = req.body;
    if (!name || !rollno || !email || !department || !password)
      return res.status(400).json({ message: "All fields are required." });

    const existing = await Student.findOne({ rollno });
    if (existing)
      return res.status(400).json({ message: "Roll number already registered." });

    const hashed = await bcrypt.hash(password, 10);
    const newStudent = new Student({ name, rollno, email, department, password: hashed });
    await newStudent.save();

    res.status(201).json({ message: "Student registered successfully" });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 🧠 Student Login
app.post("/api/login", async (req, res) => {
  try {
    const { rollno, password } = req.body;
    if (!rollno || !password)
      return res.status(400).json({ message: "Roll number and password required." });

    const student = await Student.findOne({ rollno });
    if (!student) return res.status(401).json({ message: "Invalid credentials." });

    const isMatch = await bcrypt.compare(password, student.password);
    if (!isMatch) return res.status(401).json({ message: "Invalid credentials." });

    req.session.student = {
      id: student._id,
      rollno: student.rollno,
      name: student.name,
    };

    res.json({ success: true, message: "Login successful" });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 🚪 Student Logout
app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ message: "Logged out successfully" }));
});

// ======================
// 👨‍💼 Admin Routes
// ======================

// Admin Register
app.post("/api/admin/register", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ message: "Username and password required." });

    const existing = await Admin.findOne({ username });
    if (existing)
      return res.status(400).json({ message: "Admin already exists." });

    const hashed = await bcrypt.hash(password, 10);
    const admin = new Admin({ username, password: hashed });
    await admin.save();

    res.json({ message: "Admin registered successfully" });
  } catch (err) {
    console.error("Admin register error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Admin Login
app.post("/api/admin/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ message: "Username and password required." });

    const admin = await Admin.findOne({ username });
    if (!admin) return res.status(401).json({ message: "Invalid credentials" });

    const match = await bcrypt.compare(password, admin.password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });

    req.session.admin = { id: admin._id, username: admin.username, loggedIn: true };
    res.json({ success: true, message: "Admin login successful" });
  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Admin Logout
app.post("/api/admin/logout", (req, res) => {
  req.session.destroy(() => res.json({ message: "Admin logged out" }));
});

// Middleware to protect admin routes
function requireAdmin(req, res, next) {
  if (req.session && req.session.admin && req.session.admin.loggedIn) return next();
  return res.status(403).json({ message: "Unauthorized - admin only" });
}

// ======================
// 📋 Admin: Student Management
// ======================

// View / Search all students
app.get("/api/admin/students", requireAdmin, async (req, res) => {
  const q = req.query.q || "";
  const filter = q
    ? {
        $or: [
          { name: { $regex: q, $options: "i" } },
          { rollno: { $regex: q, $options: "i" } },
          { email: { $regex: q, $options: "i" } },
        ],
      }
    : {};
  const students = await Student.find(filter).sort({ name: 1 });
  res.json(students);
});

// Update student info
app.put("/api/admin/students/:rollno", requireAdmin, async (req, res) => {
  const { rollno } = req.params;
  const { name, email, department, eventDate } = req.body;
  try {
    const updated = await Student.findOneAndUpdate(
      { rollno },
      { name, email, department, eventDate },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: "Student not found" });
    res.json({ message: "Student updated successfully", student: updated });
  } catch (err) {
    console.error("Update student error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Delete student
app.delete("/api/admin/students/:rollno", requireAdmin, async (req, res) => {
  const { rollno } = req.params;
  try {
    const deleted = await Student.findOneAndDelete({ rollno });
    if (!deleted) return res.status(404).json({ message: "Student not found" });
    res.json({ message: "Student deleted successfully" });
  } catch (err) {
    console.error("Delete student error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Assign event date
app.post("/api/admin/assign-date", requireAdmin, async (req, res) => {
  const { rollno, eventDate } = req.body;
  const updated = await Student.findOneAndUpdate({ rollno }, { eventDate }, { new: true });
  if (!updated) return res.status(404).json({ message: "Student not found" });
  res.json({ message: "Event date assigned successfully" });
});

// ======================
// 🎯 Admin: Event Management
// ======================

// Create event
app.post("/api/admin/events", requireAdmin, async (req, res) => {
  try {
    const ev = new Event(req.body);
    await ev.save();
    res.json({ message: "Event created successfully", event: ev });
  } catch (err) {
    console.error("Event create error:", err);
    res.status(500).json({ message: "Error creating event" });
  }
});

// Fetch all events
app.get("/api/admin/events", requireAdmin, async (req, res) => {
  const events = await Event.find().sort({ startTime: -1 });
  res.json(events);
});

// Delete event
app.delete("/api/admin/events/:id", requireAdmin, async (req, res) => {
  try {
    const removed = await Event.findByIdAndDelete(req.params.id);
    if (!removed) return res.status(404).json({ message: "Event not found" });
    await Result.deleteMany({ eventId: req.params.id }).catch(() => {});
    res.json({ message: "Event deleted successfully" });
  } catch (err) {
    console.error("Delete event error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get event results
app.get("/api/admin/events/:id/results", requireAdmin, async (req, res) => {
  try {
    const results = await Result.find({ eventId: req.params.id }).sort({ submittedAt: -1 });
    res.json(results);
  } catch (err) {
    console.error("Get results error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ======================
// 🎓 Student Event & Quiz
// ======================

// Student fetch all events
app.get("/api/events", async (req, res) => {
  const events = await Event.find()
    .select("title description startTime durationMinutes")
    .sort({ startTime: 1 });
  res.json(events);
});

// Student fetch single event
app.get("/api/events/:id", async (req, res) => {
  if (!req.session.student)
    return res.status(401).json({ message: "Not logged in" });

  const ev = await Event.findById(req.params.id).select(
    "title description startTime durationMinutes"
  );
  if (!ev) return res.status(404).json({ message: "Event not found" });

  const now = new Date();
  const start = new Date(ev.startTime);
  const end = new Date(start.getTime() + ev.durationMinutes * 60000);

  res.json({
    id: ev._id,
    title: ev.title,
    description: ev.description,
    startTime: start,
    durationMinutes: ev.durationMinutes,
    now,
    allowed: now >= start && now <= end,
  });
});

// Student fetch questions
app.get("/api/events/:id/questions", async (req, res) => {
  if (!req.session.student)
    return res.status(401).json({ message: "Not logged in" });

  const ev = await Event.findById(req.params.id);
  if (!ev) return res.status(404).json({ message: "Event not found" });

  const now = new Date();
  const start = new Date(ev.startTime);
  const end = new Date(start.getTime() + ev.durationMinutes * 60000);
  if (now < start) return res.status(403).json({ message: "Event not started yet" });
  if (now > end) return res.status(403).json({ message: "Event has ended" });

  const questions = ev.questions.map((q, i) => ({
    id: i,
    text: q.text,
    options: q.options,
  }));

  res.json({
    title: ev.title,
    questions,
    startTime: start,
    durationMinutes: ev.durationMinutes,
  });
});

// Student submit quiz
app.post("/api/events/:id/submit", async (req, res) => {
  if (!req.session.student)
    return res.status(401).json({ message: "Not logged in" });

  const { answers } = req.body;
  const ev = await Event.findById(req.params.id);
  if (!ev) return res.status(404).json({ message: "Event not found" });

  const now = new Date();
  const start = new Date(ev.startTime);
  const end = new Date(start.getTime() + ev.durationMinutes * 60000);
  if (now > end)
    return res.status(403).json({ message: "Time over. Submission not accepted." });

  let score = 0;
  ev.questions.forEach((q, i) => {
    if (answers[i] === q.correctIndex) score++;
  });

  const result = new Result({
    eventId: ev._id,
    studentRoll: req.session.student.rollno,
    answers,
    score,
    maxScore: ev.questions.length,
  });

  await result.save();
  res.json({ message: "Submitted", score, maxScore: ev.questions.length });
});

// ======================
// 🚀 Start Server
// ======================
app.listen(PORT, () =>
  console.log(`✅ Server running on: http://localhost:${PORT}`)
);
