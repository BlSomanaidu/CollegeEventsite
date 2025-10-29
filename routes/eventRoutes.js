import express from "express";
import Event from "../models/Event.js";
import Result from "../models/Result.js";

const router = express.Router();

// ✅ Get all events (for students)
router.get("/", async (req, res) => {
  const events = await Event.find()
    .select("title description startTime durationMinutes")
    .sort({ startTime: 1 });
  res.json(events);
});

// ✅ Get event questions (quiz start)
router.get("/:id/questions", async (req, res) => {
  if (!req.session.student) return res.status(401).json({ message: "Not logged in" });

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

  res.json({
    title: ev.title,
    questions,
    durationMinutes: ev.durationMinutes,
  });
});

// ✅ Submit quiz answers
router.post("/:id/submit", async (req, res) => {
  if (!req.session.student) return res.status(401).json({ message: "Not logged in" });

  try {
    const { answers } = req.body;
    const ev = await Event.findById(req.params.id);
    if (!ev) return res.status(404).json({ message: "Event not found" });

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

    res.json({
      message: "Quiz submitted successfully",
      score,
      maxScore: ev.questions.length,
    });
  } catch (err) {
    console.error("Submit quiz error:", err);
    res.status(500).json({ message: "Server error submitting quiz" });
  }
});

export default router;
