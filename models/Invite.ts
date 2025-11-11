import mongoose from "mongoose";

const InviteSchema = new mongoose.Schema({
  // --- CHANGE THIS ---
  // hashedInviteId: { type: String, required: true, unique: true },
  // --- TO THIS ---
  // This field will store the original ID that gets encrypted (e.g., a student's MongoDB _id)
  inviteId: { type: String, required: true, unique: true },

  questionSetId: { type: String, required: true },
  status: {
    type: String,
    enum: ["pending", "started", "submitted"],
    default: "pending",
  },
  candidateEmail: { type: String },
}, { timestamps: true });

export default mongoose.models.Invite || mongoose.model("Invite", InviteSchema);