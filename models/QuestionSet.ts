import mongoose from "mongoose";

const QuestionSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    prompt: { type: String, required: true },
    type: { type: String, required: true },
    options: { type: [String], default: [] },
  },
  { _id: false }
);

const SectionSchema = new mongoose.Schema(
  {
    sectionName: { type: String, required: true },
    questions: { type: [QuestionSchema], required: true },
  },
  { _id: false }
);

const QuestionSetSchema = new mongoose.Schema({
  candidateEmail: { type: String, required: true },
  jobId: { type: String, required: true },
  companyId: { type: String, required: true },
  candidateCode: { type: String, required: true },
  questionSetId: { type: String, required: true },
  sections: { type: [SectionSchema], default: [] },
});

export default mongoose.models.QuestionSet ||
  mongoose.model("QuestionSet", QuestionSetSchema);
