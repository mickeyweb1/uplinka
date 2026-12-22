import mongoose from "mongoose";
import Workspace from "../models/Workspace.js";

import SellerApplication from "../models/SellerApplication.js";
import User from "../models/User.js";

const cleanText = (value, maxLength = 200) => {
  if (typeof value !== "string") return "";

  return value.trim().slice(0, maxLength);
};

const isValidOptionalUrl = (value) => {
  if (!value) return true;

  try {
    const url = new URL(value);

    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
};

const getApplicationData = (body) => ({
  businessName: cleanText(body.businessName, 150),
  businessType: cleanText(body.businessType, 100),
  industry: cleanText(body.industry, 100),
  description: cleanText(body.description, 1500),
  phone: cleanText(body.phone, 30),
  state: cleanText(body.state, 80),
  city: cleanText(body.city, 80),
  website: cleanText(body.website, 300),
  socialLink: cleanText(body.socialLink, 300),
  registrationNumber: cleanText(body.registrationNumber, 100),
});


export const getMySellerApplication = async (req, res) => {
  try {
    const application = await SellerApplication.findOne({
      workspace: req.workspace._id,
    }).lean();

    return res.status(200).json({
      success: true,
      application,
      businessProfile: req.workspace.businessProfile || {},
    });
  } catch (error) {
    console.error("Get seller application error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your seller application.",
    });
  }
};

// SUBMIT OR RESUBMIT SELLER APPLICATION
export const submitSellerApplication = async (req, res) => {
  try {
    const data = getApplicationData(req.body || {});

    const requiredFields = [
      "businessName",
      "businessType",
      "industry",
      "description",
      "phone",
      "state",
      "city",
    ];

    for (const field of requiredFields) {
      if (!data[field]) {
        return res.status(400).json({
          success: false,
          message: `Please provide ${field}.`,
        });
      }
    }

    if (data.description.length < 30) {
      return res.status(400).json({
        success: false,
        message: "Your business description must contain at least 30 characters.",
      });
    }

    if (
      !isValidOptionalUrl(data.website) ||
      !isValidOptionalUrl(data.socialLink)
    ) {
      return res.status(400).json({
        success: false,
        message: "Website and social links must be valid URLs starting with http:// or https://.",
      });
    }

    const existing = await SellerApplication.findOne({
  workspace: req.workspace._id,
});

    // Do not accept duplicate applications while pending.
    if (existing?.status === "pending") {
      return res.status(409).json({
        success: false,
        message: "Your seller application is already awaiting review.",
      });
    }

    // An approved seller does not need to apply again.
    if (existing?.status === "approved") {
      return res.status(409).json({
        success: false,
        message: "Your business has already been approved as a seller.",
      });
    }

    let application;

if (existing) {
  existing.user = req.user._id;

  Object.assign(existing, data);

      existing.status = "pending";
      existing.reviewNote = "";
      existing.reviewedBy = null;
      existing.reviewedAt = null;
      existing.submittedAt = new Date();

      existing.auditTrail.push({
        action: "resubmitted",
        actor: req.user._id,
        actorRole: "user",
      });

      application = await existing.save();
    } else {
      application = await SellerApplication.create({
  user: req.user._id,
  workspace: req.workspace._id,
  ...data,
        status: "pending",
        auditTrail: [
          {
            action: "submitted",
            actor: req.user._id,
            actorRole: "user",
          },
        ],
      });
    }

    return res.status(201).json({
      success: true,
      message: "Your seller application has been submitted.",
      application,
    });
  } catch (error) {
    if (error.code === 11000) {
  const duplicateFields = Object.keys(error.keyPattern || {});

  console.error("Seller application duplicate index:", {
    keyPattern: error.keyPattern,
    keyValue: error.keyValue,
    message: error.message,
  });

  let message =
    "A duplicate seller application was detected.";

  if (duplicateFields.includes("user")) {
    message =
      "The database still has an outdated one-application-per-user restriction. Please contact support.";
  } else if (duplicateFields.includes("workspace")) {
    message =
      "This business workspace already has a seller application.";
  }

  return res.status(409).json({
    success: false,
    message,
  });
}

    console.error("Submit seller application error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to submit your seller application.",
    });
  }
};

// ADMIN: GET SELLER APPLICATIONS
export const getAdminSellerApplications = async (req, res) => {
  try {
    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
    );

    const filter = {};

    if (req.query.status) {
      if (!["pending", "approved", "rejected"].includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid application status.",
        });
      }

      filter.status = req.query.status;
    }

    const search = String(req.query.search || "").trim();

    if (search) {
      const safeSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const regex = new RegExp(safeSearch, "i");

      const matchingUsers = await User.find({
        role: { $ne: "admin" },
        $or: [
          { name: regex },
          { email: regex },
        ],
      }).select("_id");

      filter.$or = [
        { businessName: regex },
        { industry: regex },
        {
          user: {
            $in: matchingUsers.map((user) => user._id),
          },
        },
      ];
    }

    const [applications, total] = await Promise.all([
      SellerApplication.find(filter)
        .populate({
          path: "user",
          select: "name email accountType profile.phone profile.state profile.city",
        })
        .populate({
  path: "workspace",
  select: "name type businessProfile",
})
        .sort({ submittedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      SellerApplication.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      applications,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin seller applications error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve seller applications.",
    });
  }
};

export const reviewSellerApplication = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.applicationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    const status = req.body?.status;
    const reviewNote = cleanText(req.body?.reviewNote, 1000);

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Choose either approved or rejected.",
      });
    }

    if (status === "rejected" && reviewNote.length < 10) {
      return res.status(400).json({
        success: false,
        message: "Please provide a clear reason of at least 10 characters for rejection.",
      });
    }

    // FIRST: Find the application.
    const application = await SellerApplication.findById(
      req.params.applicationId
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Seller application not found.",
      });
    }

    if (application.status !== "pending") {
      return res.status(409).json({
        success: false,
        message: "This application has already been reviewed.",
      });
    }

    // SECOND: Find the associated business workspace.
    const workspace = await Workspace.findOne({
      _id: application.workspace,
      type: "business",
      isActive: true,
    });

    if (!workspace) {
      return res.status(409).json({
        success: false,
        message: "The business workspace associated with this application was not found.",
      });
    }

    // THIRD: Update the application.
    application.status = status;
    application.reviewNote = reviewNote;
    application.reviewedBy = req.user._id;
    application.reviewedAt = new Date();

    application.auditTrail.push({
      action: status,
      actor: req.user._id,
      actorRole: "admin",
      note: reviewNote,
    });

    await application.save();

    // FOURTH: Save verified business information.
    if (status === "approved") {
      const existingProfile =
        typeof workspace.businessProfile?.toObject === "function"
          ? workspace.businessProfile.toObject()
          : workspace.businessProfile || {};

      workspace.businessProfile = {
        ...existingProfile,

        businessName: application.businessName,
        businessType: application.businessType,
        industry: application.industry,
        description: application.description,
        phone: application.phone,
        state: application.state,
        city: application.city,
        website: application.website,
        socialLink: application.socialLink,
        registrationNumber: application.registrationNumber,
      };

      await workspace.save();
    }

    await application.populate({
      path: "user",
      select: "name email accountType profile.phone profile.state profile.city",
    });

    await application.populate({
      path: "workspace",
      select: "name type businessProfile",
    });

    return res.status(200).json({
      success: true,
      message: `Seller application ${status}.`,
      application,
    });

  } catch (error) {
    console.error("Review seller application error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to review this application.",
    });
  }
};
