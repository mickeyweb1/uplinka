import Workspace from "../models/Workspace.js";

const requireBusinessWorkspace = async (req, res, next) => {
  try {
    if (!req.user?.activeWorkspace) {
      return res.status(403).json({
        success: false,
        message: "No active workspace found.",
      });
    }

    const workspace = await Workspace.findOne({
      _id: req.user.activeWorkspace,
      type: "business",
      isActive: true,

      $or: [
        { owner: req.user._id },
        { "members.user": req.user._id },
      ],
    });

    if (!workspace) {
      return res.status(403).json({
        success: false,
        message: "Switch to a business workspace to continue.",
      });
    }

    req.workspace = workspace;

    next();
  } catch (error) {
    console.error("Business workspace check error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to verify your business workspace.",
    });
  }
};

export default requireBusinessWorkspace;
