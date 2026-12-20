
import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";

import {
  applyToCampaign,
  getMyCampaignApplications,
  getBusinessCampaignApplications,
  reviewCampaignApplication,
} from "../controllers/campaignApplicationController.js";

const router = express.Router();

const requireIndividualAccount = (req, res, next) => {
  if (req.user?.accountType !== "individual") {
    return res.status(403).json({
      success: false,
      message: "Only individual accounts can apply to campaigns.",
    });
  }

  next();
};

const requireBusinessAccount = (req, res, next) => {
  if (req.user?.accountType !== "business") {
    return res.status(403).json({
      success: false,
      message: "Only business accounts can review applications.",
    });
  }

  next();
};

router.use(requireTrustedOrigin);
router.use(authenticate);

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
