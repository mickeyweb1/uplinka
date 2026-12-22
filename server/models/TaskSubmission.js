import mongoose from "mongoose";

const taskSubmissionSchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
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
    message: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    evidenceUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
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

taskSubmissionSchema.index(
  { task: 1, applicant: 1 },
  { unique: true }
);

taskSubmissionSchema.index({ workspace: 1, status: 1, createdAt: -1 });
taskSubmissionSchema.index({ applicant: 1, createdAt: -1 });

export default mongoose.model("TaskSubmission", taskSubmissionSchema);
