import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    instructions: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    reward: {
      type: Number,
      required: true,
      min: 1,
    },
    slots: {
      type: Number,
      required: true,
      min: 1,
    },
    deadline: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["draft", "open", "paused", "closed"],
      default: "draft",
    },
  },
  { timestamps: true }
);

taskSchema.index({ status: 1, deadline: 1, createdAt: -1 });
taskSchema.index({ workspace: 1, createdAt: -1 });
taskSchema.index({ owner: 1, workspace: 1 });

export default mongoose.model("Task", taskSchema);
