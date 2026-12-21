
import mongoose from "mongoose";
import Campaign from "../models/Campaign.js";
import CampaignApplication from "../models/CampaignApplication.js";

const cleanText = (value, maxLength = 1000) => {
  if (typeof value !== "string") return "";

  return value.trim().slice(0, maxLength);
};

const serializeApplication = (application) => ({
  id: application._id.toString(),

  campaignId:
    application.campaign?._id?.toString() ||
    application.campaign?.toString() ||
    "",

  campaignTitle: application.campaign?.title || "",
  campaignStatus: application.campaign?.status || "",

  businessName: application.business?.name || "",
  applicantName: application.applicant?.name || "",

  message: application.message || "",
  status: application.status,

  reviewNote: application.reviewNote || "",
  reviewedAt: application.reviewedAt || null,

  createdAt: application.createdAt,
  updatedAt: application.updatedAt,
});

// INDIVIDUAL: APPLY TO AN ACTIVE CAMPAIGN
export const applyToCampaign = async (req, res) => {
  try {
    const campaignId = cleanText(req.body?.campaignId, 40);
    const message = cleanText(req.body?.message, 1000);

    if (!mongoose.isValidObjectId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Select a valid campaign.",
      });
    }

   const campaign = await Campaign.findOne({
  _id: campaignId,
  status: "active",
}).select("_id owner workspace");

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "This campaign is unavailable or no longer active.",
      });
    }

    if (!campaign.workspace) {
  return res.status(409).json({
    success: false,
    message: "This campaign is not assigned to a business workspace yet.",
  });
}

    if (campaign.owner.toString() === req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You cannot apply to your own campaign.",
      });
    }

    const existing = await CampaignApplication.findOne({
      campaign: campaign._id,
      applicant: req.user._id,
    });

    if (existing) {
      if (existing.status !== "rejected") {
        return res.status(409).json({
          success: false,
          message: "You have already applied to this campaign.",
        });
      }

      // Allow a previously rejected applicant to apply again.
      existing.status = "pending";
      existing.message = message;
      existing.reviewNote = "";
      existing.reviewedAt = null;

      await existing.save();

      await existing.populate("campaign", "title status");
      await existing.populate("business", "name");
      await existing.populate("applicant", "name");

      return res.status(200).json({
        success: true,
        message: "Your application has been submitted again.",
        application: serializeApplication(existing),
      });
    }

    const application = await CampaignApplication.create({
  campaign: campaign._id,
  business: campaign.owner,
  workspace: campaign.workspace,
  applicant: req.user._id,
  message,
  status: "pending",
});

    await application.populate("campaign", "title status");
    await application.populate("business", "name");
    await application.populate("applicant", "name");

    return res.status(201).json({
      success: true,
      message: "Your campaign application has been submitted.",
      application: serializeApplication(application),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already applied to this campaign.",
      });
    }

    console.error("Apply to campaign error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to submit your campaign application.",
    });
  }
};

// INDIVIDUAL: GET MY APPLICATIONS
export const getMyCampaignApplications = async (req, res) => {
  try {
    const applications = await CampaignApplication.find({
      applicant: req.user._id,
    })
      .populate("campaign", "title status")
      .populate("business", "name")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      applications: applications.map(serializeApplication),
    });
  } catch (error) {
    console.error("Get my applications error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your applications.",
    });
  }
};

// BUSINESS: GET APPLICATIONS FOR MY CAMPAIGNS
export const getBusinessCampaignApplications = async (req, res) => {
  try {
    const applications = await CampaignApplication.find({
  workspace: req.workspace._id,
})
      .populate("campaign", "title status")
      .populate("applicant", "name")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      applications: applications.map(serializeApplication),
    });
  } catch (error) {
    console.error("Get business applications error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve campaign applications.",
    });
  }
};


export const reviewCampaignApplication = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.applicationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    const status = cleanText(req.body?.status, 20).toLowerCase();
    const reviewNote = cleanText(req.body?.reviewNote, 1000);

    if (!["approved", "rejected", "removed"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application action.",
      });
    }

    const application = await CampaignApplication.findOne({
  _id: req.params.applicationId,
  workspace: req.workspace._id,
}).populate("campaign", "title status");

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Campaign application not found.",
      });
    }

    // Pending applications can be approved or rejected.
    const isPendingDecision =
      application.status === "pending" &&
      ["approved", "rejected"].includes(status);

    // Only an approved promoter can have participation ended.
    const isEndingParticipation =
      application.status === "approved" &&
      status === "removed";

    if (!isPendingDecision && !isEndingParticipation) {
      return res.status(409).json({
        success: false,
        message: "This application cannot be changed from its current status.",
      });
    }

    if (
      status === "approved" &&
      application.campaign?.status !== "active"
    ) {
      return res.status(409).json({
        success: false,
        message: "You cannot approve applicants for an inactive campaign.",
      });
    }

    if (status === "removed" && reviewNote.length < 10) {
      return res.status(400).json({
        success: false,
        message: "Provide a reason of at least 10 characters for ending participation.",
      });
    }

    application.status = status;
    application.reviewNote = reviewNote;
    application.reviewedAt = new Date();

    await application.save();

    await application.populate("business", "name");
    await application.populate("applicant", "name");

    return res.status(200).json({
      success: true,
      message:
        status === "removed"
          ? "Promoter participation has ended."
          : `Application ${status}.`,
      application: serializeApplication(application),
    });
  } catch (error) {
    console.error("Review application error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update this campaign application.",
    });
  }
};
