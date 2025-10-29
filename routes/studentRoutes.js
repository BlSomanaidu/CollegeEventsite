// routes/studentRoutes.js
import express from "express";
import bcrypt from "bcryptjs";
import Student from "../models/Student.js";

const router = express.Router();

// ===================================================
// 🔐 Register Student
// ===================================================
router.post("/register", async (req, res) => {
  try {
    const { name, rollno, email, department, password } = req.body;
    if (!name || !rollno || !email || !department || !password)
      return res.status(400).json({ message: "All fields required" });

    const existing = await Student.findOne({ rollno });
    if (existing)
      return res.status(400).json({ message: "Roll number already registered" });

    const hashed = await bcrypt.hash(password, 10);
    const newStudent = new Student({
      name,
      rollno,
      email,
      department,
      password: hashed,
    });

    await newStudent.save();
    res.json({ message: "Student registered successfully" });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ===================================================
// 🔑 Login Student
// ===================================================
router.post("/login", async (req, res) => {
  try {
    const { rollno, password } = req.body;
    const student = await Student.findOne({ rollno });
    if (!student) return res.status(401).json({ message: "Invalid credentials" });

    const match = await bcrypt.compare(password, student.password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });

    req.session.student = {
      id: student._id,
      rollno: student.rollno,
      name: student.name,
    };

    res.json({ success: true });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ===================================================
// 🚪 Logout Student
// ===================================================
router.post("/logout", (req, res) => {
  req.session.destroy(() => res.json({ message: "Logged out" }));
});

export default router;
