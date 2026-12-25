import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Business notifications are scoped to a workspace.
    // Buyer order updates use null so they appear in both workspaces.
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      default: null,
    },

    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },

    type: {
      type: String,
      enum: ["order_paid", "order_status"],
      required: true,
    },

    title: {
      type: String,
      required: true,
      maxlength: 120,
    },

    message: {
      type: String,
      required: true,
      maxlength: 300,
    },

    href: {
      type: String,
      default: "",
      maxlength: 300,
    },

    dedupeKey: {
      type: String,
      required: true,
      unique: true,
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

notificationSchema.index({
  recipient: 1,
  workspace: 1,
  createdAt: -1,
});

export default mongoose.model("Notification", notificationSchema);
