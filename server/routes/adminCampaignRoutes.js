import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireAdmin from "../middleware/requireAdmin.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";

import {
  getAdminCampaigns,
  reviewCampaign,
} from "../controllers/adminCampaignController.js";

const router = express.Router();

router.use(requireTrustedOrigin);
router.use(authenticate);
router.use(requireAdmin);

router.get("/", getAdminCampaigns);

router.patch("/:campaignId/review", reviewCampaign);

export default router;