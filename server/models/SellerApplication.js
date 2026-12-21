import mongoose from "mongoose";

const auditEntrySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ["submitted", "resubmitted", "approved", "rejected"],
      required: true,
    },

    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    actorRole: {
      type: String,
      enum: ["user", "admin"],
      required: true,
    },

    note: {
      type: String,
      maxlength: 1000,
      default: "",
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const sellerApplicationSchema = new mongoose.Schema(
  {
    // The business workspace being verified.
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },

    // The user who submitted the application.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    businessName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    businessType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    industry: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 30,
      maxlength: 1500,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },

    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    website: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },

    socialLink: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },

    registrationNumber: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },

    reviewNote: {
      type: String,
      maxlength: 1000,
      default: "",
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    submittedAt: {
      type: Date,
      default: Date.now,
    },

    auditTrail: {
      type: [auditEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const SellerApplication = mongoose.model(
  "SellerApplication",
  sellerApplicationSchema
);

export default SellerApplication;