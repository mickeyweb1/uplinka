import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireAdmin from "../middleware/requireAdmin.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";

import {
  getAdminSellerApplications,
  reviewSellerApplication,
} from "../controllers/sellerApplicationController.js";

const router = express.Router();

router.use(requireTrustedOrigin);
router.use(authenticate);
router.use(requireAdmin);

router.get("/", getAdminSellerApplications);

router.patch("/:applicationId/review", reviewSellerApplication);

export default router;