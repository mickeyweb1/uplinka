import Workspace from "../models/Workspace.js";
import SellerApplication from "../models/SellerApplication.js";

const cleanText = (value, maxLength = 200) => {
  if (typeof value !== "string") return null;

  return value.trim().slice(0, maxLength);
};

const slugify = (value) => {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
.slice(0, 50)
.replace(/-+$/g, "");
};

const isValidUrl = (value) => {
  if (!value) return true;

  try {
    const url = new URL(value);

    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
};

const isWorkspaceManager = (workspace, userId) => {
  const id = userId.toString();

  if (workspace.owner.toString() === id) {
    return true;
  }

  const membership = workspace.members.find(
    (member) => member.user.toString() === id
  );

  return ["owner", "admin"].includes(membership?.role);
};

const serializeProfile = (workspace) => {
  const profile =
    workspace.businessProfile &&
    typeof workspace.businessProfile.toObject === "function"
      ? workspace.businessProfile.toObject()
      : workspace.businessProfile || {};

  // Registration numbers are not part of the public profile response.
  const { registrationNumber, ...publicProfile } = profile;

  return {
    workspaceId: workspace._id.toString(),
    workspaceName: workspace.name,
    storeSlug: workspace.storeSlug || "",
    profile: publicProfile,
  };
};

// GET BUSINESS PROFILE
export const getBusinessProfile = async (req, res) => {
  try {
    const [application] = await Promise.all([
      SellerApplication.findOne({
        workspace: req.workspace._id,
      })
        .select("status submittedAt reviewedAt reviewNote")
        .lean(),
    ]);

    return res.status(200).json({
      success: true,

      ...serializeProfile(req.workspace),

      verification: application
        ? {
            status: application.status,
            submittedAt: application.submittedAt,
            reviewedAt: application.reviewedAt,
            reviewNote: application.reviewNote,
          }
        : {
            status: "not_submitted",
            submittedAt: null,
            reviewedAt: null,
            reviewNote: "",
          },
    });
  } catch (error) {
    console.error("Get business profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve business profile.",
    });
  }
};

// UPDATE BUSINESS PROFILE
export const updateBusinessProfile = async (req, res) => {
  try {
    const workspace = req.workspace;

    // Only workspace owners and administrators can edit business identity.
    if (!isWorkspaceManager(workspace, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to edit this business profile.",
      });
    }

    const body = req.body || {};

    const existingProfile =
      typeof workspace.businessProfile?.toObject === "function"
        ? workspace.businessProfile.toObject()
        : workspace.businessProfile || {};

    const profile = { ...existingProfile };

    // Business name
    const businessName = cleanText(
      body.businessName ?? existingProfile.businessName ?? workspace.name,
      150
    );

    if (!businessName || businessName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Business name must contain at least 2 characters.",
      });
    }

    profile.businessName = businessName;

    // Editable text fields.
    const fields = {
      tagline: 160,
      industry: 100,
      businessType: 100,
      description: 1500,
      phone: 30,
      whatsappNumber: 30,
      contactEmail: 254,
      state: 80,
      city: 80,
      website: 300,
      socialLink: 300,
      logoUrl: 1000,
      coverImageUrl: 1000,
    };

    for (const [field, maxLength] of Object.entries(fields)) {
      if (Object.hasOwn(body, field)) {
        const value = cleanText(body[field], maxLength);

        if (value === null) {
          return res.status(400).json({
            success: false,
            message: `Invalid value for ${field}.`,
          });
        }

        profile[field] = value;
      }
    }

    // Contact email validation.
    if (
      profile.contactEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.contactEmail)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid contact email.",
      });
    }

    // URL validation.
    const urlFields = [
      "website",
      "socialLink",
      "logoUrl",
      "coverImageUrl",
    ];

    for (const field of urlFields) {
      if (!isValidUrl(profile[field])) {
        return res.status(400).json({
          success: false,
          message: `${field} must be a valid HTTP or HTTPS URL.`,
        });
      }
    }

    // Storefront slug.
    // Storefront slug: optional and selected by the business owner.
    let storeSlug = workspace.storeSlug || null;

    if (Object.hasOwn(body, "storeSlug")) {
      const rawStoreSlug = cleanText(body.storeSlug, 100);

      if (rawStoreSlug === null) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid storefront name.",
        });
      }

      // Blank means the business has not chosen a storefront URL.
      storeSlug = rawStoreSlug
        ? slugify(rawStoreSlug)
        : null;
    }

    if (storeSlug && storeSlug.length < 3) {
      return res.status(400).json({
        success: false,
        message: "Storefront URL must contain at least 3 characters.",
      });
    }

    if (
      storeSlug &&
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(storeSlug)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please use a valid storefront name.",
      });
    }

    // Only check uniqueness when a storefront URL was provided.
    if (storeSlug) {
      const existingSlug = await Workspace.findOne({
        storeSlug,
        type: "business",
        _id: { $ne: workspace._id },
      }).select("_id");

      if (existingSlug) {
        return res.status(409).json({
          success: false,
          message:
            "This storefront URL is already taken. Please choose another one.",
        });
      }
    }

    workspace.storeSlug = storeSlug;

    // Update the workspace display name.
    workspace.name = businessName.slice(0, 120);

    workspace.businessProfile = profile;

    await workspace.save();

    return res.status(200).json({
      success: true,
      message: "Business profile updated successfully.",

      ...serializeProfile(workspace),
    });
  } catch (error) {
       if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "This storefront URL is already in use. Please choose another one.",
      });
    }

    console.error("Update business profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update business profile.",
    });
  }
};
