import mongoose from "mongoose";
import Campaign from "../models/Campaign.js";

const cleanText = (value, maxLength = 1000) => {
  if (typeof value !== "string") return "";

  return value.trim().slice(0, maxLength);
};

// ADMIN: GET CAMPAIGNS FOR REVIEW
export const getAdminCampaigns = async (req, res) => {
  try {
    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
    );

    const status = req.query.status || "pending";

    const allowedStatuses = [
      "pending",
      "active",
      "rejected",
      "all",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign status.",
      });
    }

    const filter = {};

    if (status !== "all") {
      filter.status = status;
    }

    const [campaigns, total] = await Promise.all([
      Campaign.find(filter)
        .populate("owner", "name email")
        .populate(
          "product",
          "name category imageUrl price priceMode"
        )
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Campaign.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      campaigns,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin campaigns error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve campaigns.",
    });
  }
};

// ADMIN: APPROVE OR REJECT CAMPAIGN
export const reviewCampaign = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const status = req.body?.status;
    const reviewNote = cleanText(req.body?.reviewNote);

    if (!["active", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Choose approve or reject.",
      });
    }

    if (status === "rejected" && reviewNote.length < 10) {
      return res.status(400).json({
        success: false,
        message: "A rejection reason of at least 10 characters is required.",
      });
    }

    const campaign = await Campaign.findOne({
      _id: req.params.campaignId,
      status: "pending",
    });

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Pending campaign not found.",
      });
    }

    campaign.status = status;
    campaign.reviewNote = reviewNote;
    campaign.reviewedBy = req.user._id;
    campaign.reviewedAt = new Date();

    await campaign.save();

    return res.status(200).json({
      success: true,
      message: `Campaign ${status === "active" ? "approved" : "rejected"}.`,
      campaign,
    });
  } catch (error) {
    console.error("Campaign review error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to review campaign.",
    });
  }
};