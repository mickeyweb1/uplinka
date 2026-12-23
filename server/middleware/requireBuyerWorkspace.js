import Workspace from "../models/Workspace.js";

const requireBuyerWorkspace = async (req, res, next) => {
  try {
    if (!req.user?.activeWorkspace) {
      return res.status(403).json({
        success: false,
        message: "Select a workspace before checking out.",
      });
    }

    const workspace = await Workspace.findOne({
      _id: req.user.activeWorkspace,
      type: { $in: ["personal", "business"] },
      isActive: true,
      $or: [
        { owner: req.user._id },
        { "members.user": req.user._id },
      ],
    });

    if (!workspace) {
      return res.status(403).json({
        success: false,
        message: "Your active workspace is unavailable.",
      });
    }

    req.workspace = workspace;
    next();
  } catch (error) {
    console.error("Buyer workspace check error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to verify your workspace.",
    });
  }
};

export default requireBuyerWorkspace;
