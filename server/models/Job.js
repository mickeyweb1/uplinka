import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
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
      maxlength: 120,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    employmentType: {
      type: String,
      enum: ["full_time", "part_time", "contract", "internship", "temporary"],
      required: true,
    },
    workplaceType: {
      type: String,
      enum: ["onsite", "hybrid", "remote"],
      required: true,
    },
    location: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },
    salary: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "Negotiable",
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    responsibilities: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: "",
    },
    requirements: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    applicationDeadline: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["open", "closed"],
      default: "open",
    },
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, applicationDeadline: 1, createdAt: -1 });
jobSchema.index({ owner: 1, workspace: 1, createdAt: -1 });

export default mongoose.model("Job", jobSchema);
