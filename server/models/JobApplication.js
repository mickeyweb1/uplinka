import mongoose from "mongoose";

const jobApplicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },
    business: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    coverLetter: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    resumeUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    portfolioUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    status: {
      type: String,
      enum: ["pending", "reviewing", "shortlisted", "accepted", "rejected"],
      default: "pending",
    },
    reviewNote: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

jobApplicationSchema.index(
  { job: 1, applicant: 1 },
  { unique: true }
);

jobApplicationSchema.index({ workspace: 1, status: 1, createdAt: -1 });
jobApplicationSchema.index({ applicant: 1, createdAt: -1 });

export default mongoose.model("JobApplication", jobApplicationSchema);
