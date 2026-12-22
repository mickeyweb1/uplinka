import mongoose from "mongoose";

const earningSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },
    submission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TaskSubmission",
      required: true,
      unique: true,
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
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: ["pending", "confirmed"],
      default: "confirmed",
    },
    description: {
      type: String,
      trim: true,
      default: "Approved paid task",
    },
  },
  { timestamps: true }
);

earningSchema.index({ user: 1, createdAt: -1 });
earningSchema.index({ workspace: 1, createdAt: -1 });

export default mongoose.model("Earning", earningSchema);
