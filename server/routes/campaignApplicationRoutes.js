import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";

import requirePersonalWorkspace from "../middleware/requirePersonalWorkspace.js";
import requireBusinessWorkspace from "../middleware/requireBusinessWorkspace.js";

import {
  applyToCampaign,
  getMyCampaignApplications,
  getBusinessCampaignApplications,
  reviewCampaignApplication,
} from "../controllers/campaignApplicationController.js";

const router = express.Router();

router.use(requireTrustedOrigin);
router.use(authenticate);

// PERSONAL WORKSPACE
router.get(
  "/my",
  requirePersonalWorkspace,
  getMyCampaignApplications
);

router.post(
  "/",
  requirePersonalWorkspace,
  applyToCampaign
);

// BUSINESS WORKSPACE
router.get(
  "/business",
  requireBusinessWorkspace,
  getBusinessCampaignApplications
);

router.patch(
  "/:applicationId/review",
  requireBusinessWorkspace,
  reviewCampaignApplication
);

export default router;