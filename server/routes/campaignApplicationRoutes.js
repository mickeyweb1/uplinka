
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
// Personal workspace: applying to campaigns.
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

// Business workspace: managing promoter applications.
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

// Individual routes
router.get(
  "/my",
  requireIndividualAccount,
  getMyCampaignApplications
);

router.post(
  "/",
  requireIndividualAccount,
  applyToCampaign
);

// Business routes
router.get(
  "/business",
  requireBusinessAccount,
  getBusinessCampaignApplications
);

router.patch(
  "/:applicationId/review",
  requireBusinessAccount,
  reviewCampaignApplication
);

export default router;
