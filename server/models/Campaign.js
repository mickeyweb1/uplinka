import mongoose from "mongoose";

const campaignSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    workspace: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Workspace",
  default: null,
},
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    // Product details are stored as snapshots.
    productName: {
      type: String,
      required: true,
      maxlength: 90,
    },

    productType: {
      type: String,
      enum: ["product", "service"],
      required: true,
    },

    productPrice: {
      type: Number,
      default: null,
    },

    productPriceMode: {
      type: String,
      enum: ["fixed", "quote"],
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 90,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    rewardType: {
      type: String,
      enum: ["percentage", "fixed"],
      required: true,
    },

    rewardValue: {
      type: Number,
      required: true,
      min: 0.01,
    },

    requirements: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },

    approvalMode: {
      type: String,
      enum: ["manual"],
      default: "manual",
    },
    reviewNote: {
  type: String,
  trim: true,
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

    status: {
      type: String,
      enum: ["draft", "pending", "active", "paused", "rejected"],
      default: "draft",
    },
  },
  {
    timestamps: true,
  }
);

campaignSchema.index({ owner: 1, updatedAt: -1 });
campaignSchema.index({ workspace: 1, updatedAt: -1 });

const Campaign = mongoose.model("Campaign", campaignSchema);

export default Campaign;
