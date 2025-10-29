import express from "express";
import Event from "../models/Event.js";
import Result from "../models/Result.js";

const router = express.Router();

// ✅ Student - view personal result (only if published)
router.get("/my/:eventId", async (req, res) => {
  if (!req.session.student) return res.status(401).json({ message: "Not logged in" });

  try {
    const { eventId } = req.params;
    const studentRoll = req.session.student.rollno;
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: "Event not found" });

    if (!event.resultsPublished) {
      return res.status(403).json({ message: "Results not yet published by admin" });
    }

    const allResults = await Result.find({ eventId }).sort({ score: -1, submittedAt: 1 }).lean();
    const myResult = allResults.find((r) => r.studentRoll === studentRoll);
    if (!myResult) return res.status(404).json({ message: "You didn’t participate in this quiz" });

    const rank = allResults.findIndex((r) => r.studentRoll === studentRoll) + 1;

    res.json({
      eventTitle: event.title,
      score: myResult.score,
      maxScore: myResult.maxScore,
      rank,
      totalParticipants: allResults.length,
      submittedAt: myResult.submittedAt,
    });
  } catch (err) {
    console.error("My result fetch error:", err);
    res.status(500).json({ message: "Server error fetching result" });
  }
});

// ✅ Admin - view all results of event
router.get("/admin/:eventId", async (req, res) => {
  if (!req.session.admin) return res.status(403).json({ message: "Unauthorized - admin only" });

  try {
    const eventId = req.params.eventId;
    const results = await Result.find({ eventId }).sort({ score: -1, submittedAt: 1 });
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: "Event not found" });

    res.json({ eventTitle: event.title, results });
  } catch (err) {
    console.error("Admin results fetch error:", err);
    res.status(500).json({ message: "Server error fetching admin results" });
  }
});

export default router;
