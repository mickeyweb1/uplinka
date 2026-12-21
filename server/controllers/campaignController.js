import mongoose from "mongoose";
import Campaign from "../models/Campaign.js";
import Product from "../models/Product.js";

const cleanText = (value, maxLength = 200) => {
  if (typeof value !== "string") return "";

  return value.trim().slice(0, maxLength);
};

const serializeCampaign = (campaign) => ({
  id: campaign._id.toString(),
  productId: campaign.product.toString(),

  productName: campaign.productName,
  productType: campaign.productType,
  workspaceId: campaign.workspace?.toString() || null,
  productPrice: campaign.productPrice,
  reviewNote: campaign.reviewNote || "",
reviewedAt: campaign.reviewedAt || null,
  productPriceMode: campaign.productPriceMode,

  title: campaign.title,
  description: campaign.description,

  rewardType: campaign.rewardType,
  rewardValue: campaign.rewardValue,

  requirements: campaign.requirements,

  approvalMode: campaign.approvalMode,
  status: campaign.status,

  createdAt: campaign.createdAt,
  updatedAt: campaign.updatedAt,
});

export const submitCampaignForReview = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Campaign.findOne({
  _id: req.params.campaignId,
  owner: req.user._id,
  workspace: req.workspace._id,
  status: "draft",
});

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign draft not found.",
      });
    }

    campaign.status = "pending";
    campaign.reviewNote = "";
    campaign.reviewedBy = null;
    campaign.reviewedAt = null;

    await campaign.save();

    return res.status(200).json({
      success: true,
      message: "Campaign submitted for review.",
      campaign: serializeCampaign(campaign),
    });
  } catch (error) {
    console.error("Campaign submission error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to submit campaign for review.",
    });
  }
};

const validateCampaignInput = (body = {}) => {
  const productId = cleanText(body.productId, 40);
  const title = cleanText(body.title, 90);
  const description = cleanText(body.description, 1000);
  const rewardType = cleanText(body.rewardType, 20);
  const requirements = cleanText(body.requirements, 1500);
  const rewardValue = Number(body.rewardValue);

  if (!mongoose.isValidObjectId(productId)) {
    return { error: "Select a valid product or service." };
  }

  if (!title) {
    return { error: "Please provide a campaign name." };
  }

  if (!description) {
    return { error: "Please provide a campaign description." };
  }

  if (!requirements) {
    return { error: "Please provide promoter requirements." };
  }

  if (!["percentage", "fixed"].includes(rewardType)) {
    return { error: "Choose a valid commission type." };
  }

  if (!Number.isFinite(rewardValue) || rewardValue <= 0) {
    return { error: "Enter a valid commission amount." };
  }

  if (rewardType === "percentage" && rewardValue > 100) {
    return {
      error: "Percentage commission cannot be more than 100%.",
    };
  }

  return {
    data: {
      productId,
      title,
      description,
      rewardType,
      rewardValue,
      requirements,
    },
  };
};

// GET MY CAMPAIGNS
export const getMyCampaigns = async (req, res) => {
  try {
   const campaigns = await Campaign.find({
  owner: req.user._id,
  workspace: req.workspace._id,
})
  .sort({ updatedAt: -1 })
  .lean();

    return res.status(200).json({
      success: true,
      campaigns: campaigns.map(serializeCampaign),
    });
  } catch (error) {
    console.error("Get campaigns error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your campaigns.",
    });
  }
};

// CREATE CAMPAIGN
export const createCampaign = async (req, res) => {
  try {
    const validation = validateCampaignInput(req.body || {});

    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const product = await Product.findOne({
  _id: validation.data.productId,
  owner: req.user._id,
  workspace: req.workspace._id,
});

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "The selected product or service was not found.",
      });
    }

   const campaign = await Campaign.create({
  owner: req.user._id,
  workspace: req.workspace._id,
  product: product._id,

  productName: product.name,
  productType: product.type,
  productPrice: product.price,
  productPriceMode: product.priceMode,

  title: validation.data.title,
  description: validation.data.description,
  rewardType: validation.data.rewardType,
  rewardValue: validation.data.rewardValue,
  requirements: validation.data.requirements,

  approvalMode: "manual",
  status: "draft",
});

    return res.status(201).json({
      success: true,
      message: "Campaign draft saved successfully.",
      campaign: serializeCampaign(campaign),
    });
  } catch (error) {
    console.error("Create campaign error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to save your campaign.",
    });
  }
};

// UPDATE CAMPAIGN DRAFT
export const updateCampaign = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Campaign.findOne({
      _id: req.params.campaignId,
      owner: req.user._id,
      workspace: req.workspace._id,
      status: { $in: ["draft", "rejected"] },
    });

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign draft not found.",
      });
    }

    const validation = validateCampaignInput(req.body || {});

    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

   const product = await Product.findOne({
  _id: validation.data.productId,
  owner: req.user._id,
  workspace: req.workspace._id,
});

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "The selected product or service was not found.",
      });
    }

    campaign.product = product._id;
    campaign.productName = product.name;
    campaign.productType = product.type;
    campaign.productPrice = product.price;
    campaign.productPriceMode = product.priceMode;
    campaign.status = "draft";
campaign.reviewNote = "";
campaign.reviewedBy = null;
campaign.reviewedAt = null;

    campaign.title = validation.data.title;
    campaign.description = validation.data.description;
    campaign.rewardType = validation.data.rewardType;
    campaign.rewardValue = validation.data.rewardValue;
    campaign.requirements = validation.data.requirements;

    await campaign.save();

    return res.status(200).json({
      success: true,
      message: "Campaign draft updated.",
      campaign: serializeCampaign(campaign),
    });
  } catch (error) {
    console.error("Update campaign error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update your campaign.",
    });
  }
};

// DELETE CAMPAIGN DRAFT
export const deleteCampaign = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Campaign.findOneAndDelete({
      _id: req.params.campaignId,
      owner: req.user._id,
      workspace: req.workspace._id,
     status: { $in: ["draft", "rejected"] },
    });

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign draft not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Campaign draft deleted.",
    });
  } catch (error) {
    console.error("Delete campaign error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete your campaign.",
    });
  }
};
