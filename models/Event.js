import mongoose from "mongoose";

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  options: { type: [String], required: true },
  correctIndex: { type: Number, required: true },
});

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  startTime: { type: Date, required: true },
  durationMinutes: { type: Number, required: true },
  questions: [questionSchema],
  resultsPublished: { type: Boolean, default: false },
});

export default mongoose.model("Event", eventSchema);
