import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";
import requireBusinessWorkspace from "../middleware/requireBusinessWorkspace.js";
import requireBusinessWorkspace from "../middleware/requireBusinessWorkspace.js";

import {
  getMyCampaigns,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  submitCampaignForReview,
} from "../controllers/campaignController.js";

const router = express.Router();

router.use(requireTrustedOrigin);
router.use(authenticate);
router.use(requireBusinessWorkspace);

router.get("/", getMyCampaigns);

router.post("/", createCampaign);
router.post(
  "/:campaignId/submit-review",
  submitCampaignForReview
);

router.patch("/:campaignId", updateCampaign);

router.delete("/:campaignId", deleteCampaign);

export default router;
