
import mongoose from "mongoose";

const campaignApplicationSchema = new mongoose.Schema(
  {
    campaign: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Campaign",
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
  default: null,
},

    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    message: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    status: {
  type: String,
  enum: ["pending", "approved", "rejected", "removed"],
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
  {
    timestamps: true,
  }
);

// One application record per person per campaign.
campaignApplicationSchema.index(
  { campaign: 1, applicant: 1 },
  { unique: true }
);

campaignApplicationSchema.index({
  business: 1,
  status: 1,
  createdAt: -1,
});

campaignApplicationSchema.index({
  applicant: 1,
  createdAt: -1,
});

campaignApplicationSchema.index({
  workspace: 1,
  status: 1,
  createdAt: -1,
});

const CampaignApplication = mongoose.model(
  "CampaignApplication",
  campaignApplicationSchema
);

export default CampaignApplication;
