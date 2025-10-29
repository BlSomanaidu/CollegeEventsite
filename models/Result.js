import mongoose from "mongoose";

const resultSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Event",
    required: true,
  },
  studentRoll: { type: String, required: true },
  answers: { type: [Number], required: true },
  score: { type: Number, required: true },
  maxScore: { type: Number, required: true },
  submittedAt: { type: Date, default: Date.now },
});

export default mongoose.model("Result", resultSchema);
