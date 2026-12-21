import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";

import {
  getMyWorkspaces,
  createBusinessWorkspace,
  switchWorkspace,
} from "../controllers/workspaceController.js";

const router = express.Router();

router.use(requireTrustedOrigin);
router.use(authenticate);

// Administrators use their separate dashboard.
router.use((req, res, next) => {
  if (req.user?.role === "admin") {
    return res.status(403).json({
      success: false,
      message: "Administrators cannot use user workspaces.",
    });
  }

  next();
});

// Get all workspaces.
router.get("/", getMyWorkspaces);

// Create a business workspace.
router.post("/", createBusinessWorkspace);

// Switch active workspace.
router.post("/:workspaceId/switch", switchWorkspace);

export default router;