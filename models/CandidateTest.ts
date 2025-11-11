import mongoose from "mongoose";

const AnswerSchema = new mongoose.Schema(
  {
    questionId: String,
    prompt: String,
    type: String,
    options: [String],
    answer: mongoose.Schema.Types.Mixed,
  },
  { _id: false }
);

const SectionAnswersSchema = new mongoose.Schema(
  {
    sectionName: { type: String, required: true },
    answers: [AnswerSchema],
  },
  { _id: false }
);

const CandidateTestSchema = new mongoose.Schema({
  inviteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invite' },
  email: String,
  jobId: String,
  companyId: String,
  candidateCode: String,
  testStartTime: Date,
  testDuration: Number,
  questionSetId: String,
  testStatus: {
    type: String,
    enum: ["started", "submitted"],
    default: "started",
  },
  answers: [SectionAnswersSchema],
  blurCount: { type: Number, default: 0 },
  awayTimeSeconds: { type: Number, default: 0 },
});

export default mongoose.models.CandidateTest ||
  mongoose.model("CandidateTest", CandidateTestSchema);
