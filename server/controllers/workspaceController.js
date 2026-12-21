import mongoose from "mongoose";
import Workspace from "../models/Workspace.js";

const cleanText = (value, maxLength = 120) => {
  if (typeof value !== "string") return "";

  return value.trim().slice(0, maxLength);
};

// Check whether a user belongs to a workspace.
const findUserWorkspace = async (user, workspaceId = null) => {
  const query = {
    isActive: true,
    $or: [
      { owner: user._id },
      { "members.user": user._id },
    ],
  };

  if (workspaceId) {
    query._id = workspaceId;
  }

  return Workspace.findOne(query);
};

// Ensure the user has at least one workspace.
const ensureDefaultWorkspace = async (user) => {
  const membershipFilter = {
    isActive: true,
    $or: [
      { owner: user._id },
      { "members.user": user._id },
    ],
  };

  let personalWorkspace = await Workspace.findOne({
    ...membershipFilter,
    type: "personal",
  }).sort({ createdAt: 1 });

  let createdPersonalWorkspace = false;

  if (!personalWorkspace) {
    personalWorkspace = await Workspace.create({
      name: `${user.name}'s Workspace`,
      type: "personal",
      owner: user._id,
      members: [
        {
          user: user._id,
          role: "owner",
        },
      ],
    });

    createdPersonalWorkspace = true;
  }

  // Keep a legacy business account's business workspace.
  if (user.accountType === "business") {
    const existingBusinessWorkspace = await Workspace.findOne({
      owner: user._id,
      type: "business",
      isActive: true,
    });

    if (!existingBusinessWorkspace) {
      await Workspace.create({
        name: `${user.name}'s Business`,
        type: "business",
        owner: user._id,
        members: [
          {
            user: user._id,
            role: "owner",
          },
        ],
        businessProfile: {
          industry: user.businessProfile?.industry || "",
          businessType: user.businessProfile?.businessType || "",
        },
      });
    }
  }

  let activeWorkspace = null;

  if (user.activeWorkspace) {
    activeWorkspace = await Workspace.findOne({
      _id: user.activeWorkspace,
      ...membershipFilter,
    });
  }

  // First-time Personal workspace creation becomes the default.
  if (!activeWorkspace || createdPersonalWorkspace) {
    activeWorkspace = personalWorkspace;
  }

  if (
    !user.activeWorkspace ||
    user.activeWorkspace.toString() !== activeWorkspace._id.toString()
  ) {
    user.activeWorkspace = activeWorkspace._id;
    await user.save();
  }

  return activeWorkspace;
};

// Format workspace data before sending it to the frontend.
const serializeWorkspace = (workspace, userId) => {
  const membership = (workspace.members || []).find(
    (member) =>
      member.user.toString() === userId.toString()
  );

  const role =
    membership?.role ||
    (
      workspace.owner.toString() === userId.toString()
        ? "owner"
        : "member"
    );

  return {
    id: workspace._id.toString(),
    name: workspace.name,
    type: workspace.type,
    storeSlug: workspace.storeSlug || "",
    role,
    ownerId: workspace.owner.toString(),
    businessProfile: workspace.businessProfile || {},
    createdAt: workspace.createdAt,
    updatedAt: workspace.updatedAt,
  };
};

// GET ALL WORKSPACES
export const getMyWorkspaces = async (req, res) => {
  try {
    await ensureDefaultWorkspace(req.user);

    const workspaces = await Workspace.find({
      isActive: true,
      $or: [
        { owner: req.user._id },
        { "members.user": req.user._id },
      ],
    }).sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      activeWorkspaceId:
        req.user.activeWorkspace?.toString() || null,

      workspaces: workspaces.map((workspace) =>
        serializeWorkspace(workspace, req.user._id)
      ),
    });
  } catch (error) {
    console.error("Get workspaces error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your workspaces.",
    });
  }
};

// CREATE A BUSINESS WORKSPACE
export const createBusinessWorkspace = async (req, res) => {
  try {
    const name = cleanText(req.body?.name);

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Please provide a workspace name.",
      });
    }

    const rawName = req.body?.name;

    if (
      typeof rawName !== "string" ||
      rawName.trim().length > 120
    ) {
      return res.status(400).json({
        success: false,
        message: "Workspace name cannot exceed 120 characters.",
      });
    }

    // Make sure the account has its default workspace.
    await ensureDefaultWorkspace(req.user);

    const businessInput =
      req.body?.businessProfile &&
      typeof req.body.businessProfile === "object"
        ? req.body.businessProfile
        : {};

    const workspace = await Workspace.create({
      name,
      type: "business",
      owner: req.user._id,

      members: [
        {
          user: req.user._id,
          role: "owner",
        },
      ],

      businessProfile: {
        industry: cleanText(businessInput.industry, 100),
        businessType: cleanText(
          businessInput.businessType,
          100
        ),
      },
    });

    // Automatically activate the newly created workspace.
    req.user.activeWorkspace = workspace._id;
    await req.user.save();

    return res.status(201).json({
      success: true,
      message: "Business workspace created successfully.",
      activeWorkspaceId: workspace._id.toString(),
      workspace: serializeWorkspace(
        workspace,
        req.user._id
      ),
    });
  } catch (error) {
    console.error("Create workspace error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create your business workspace.",
    });
  }
};

// SWITCH ACTIVE WORKSPACE
export const switchWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!mongoose.isValidObjectId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workspace ID.",
      });
    }

    // Only allow workspaces the logged-in user belongs to.
    const workspace = await findUserWorkspace(
      req.user,
      workspaceId
    );

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "Workspace not found or access denied.",
      });
    }

    req.user.activeWorkspace = workspace._id;
    await req.user.save();

    return res.status(200).json({
      success: true,
      message: "Workspace switched successfully.",
      activeWorkspaceId: workspace._id.toString(),
      workspace: serializeWorkspace(
        workspace,
        req.user._id
      ),
    });
  } catch (error) {
    console.error("Switch workspace error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to switch workspace.",
    });
  }
};
