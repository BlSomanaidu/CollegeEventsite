import express from "express";
import bcrypt from "bcryptjs";
import Admin from "../models/Admin.js";
import Event from "../models/Event.js";
import Result from "../models/Result.js";

const router = express.Router();

// 🔒 Middleware for admin-only access
function requireAdmin(req, res, next) {
  if (req.session && req.session.admin && req.session.admin.loggedIn) return next();
  return res.status(403).json({ message: "Unauthorized - admin only" });
}

// ✅ Admin Register
router.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ message: "All fields required" });

    const existing = await Admin.findOne({ username });
    if (existing)
      return res.status(400).json({ message: "Admin already exists" });

    const hashed = await bcrypt.hash(password, 10);
    const admin = new Admin({ username, password: hashed });
    await admin.save();
    res.json({ message: "Admin registered successfully" });
  } catch (err) {
    console.error("Admin register error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Admin Login
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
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

// ✅ Admin Logout
router.post("/logout", (req, res) => {
  req.session.destroy(() => res.json({ message: "Admin logged out" }));
});

// 🎯 Create Event
router.post("/events", requireAdmin, async (req, res) => {
  try {
    const ev = new Event(req.body);
    await ev.save();
    res.json({ message: "Event created successfully", event: ev });
  } catch (err) {
    console.error("Event create error:", err);
    res.status(500).json({ message: "Server error while creating event" });
  }
});

// 📋 Get All Events
router.get("/events", requireAdmin, async (req, res) => {
  const events = await Event.find().sort({ startTime: -1 });
  res.json(events);
});

// 🗑️ Delete Event (and its results)
router.delete("/events/:id", requireAdmin, async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    await Result.deleteMany({ eventId: req.params.id });
    res.json({ message: "Event and related results deleted" });
  } catch (err) {
    console.error("Event delete error:", err);
    res.status(500).json({ message: "Error deleting event" });
  }
});

// 🏁 Publish/Unpublish Results
router.post("/events/:id/publish-results", requireAdmin, async (req, res) => {
  try {
    const { publish } = req.body;
    const event = await Event.findByIdAndUpdate(
      req.params.id,
      { resultsPublished: !!publish },
      { new: true }
    );
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json({
      message: `Results ${publish ? "published" : "unpublished"} successfully`,
      event,
    });
  } catch (err) {
    console.error("Publish results error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
