import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";

import {
  getMyCampaigns,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  submitCampaignForReview,
} from "../controllers/campaignController.js";

const router = express.Router();

const requireBusinessAccount = (req, res, next) => {
  if (req.user?.accountType !== "business") {
    return res.status(403).json({
      success: false,
      message: "Only business accounts can manage campaigns.",
    });
  }

  next();
};

router.use(requireTrustedOrigin);
router.use(authenticate);
router.use(requireBusinessAccount);

router.get("/", getMyCampaigns);

router.post("/", createCampaign);
router.post(
  "/:campaignId/submit-review",
  submitCampaignForReview
);

router.patch("/:campaignId", updateCampaign);

router.delete("/:campaignId", deleteCampaign);

export default router;
