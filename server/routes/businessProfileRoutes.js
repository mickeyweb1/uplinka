import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";
import requireBusinessWorkspace from "../middleware/requireBusinessWorkspace.js";

import {
  getBusinessProfile,
  updateBusinessProfile,
} from "../controllers/businessProfileController.js";

const router = express.Router();

router.use(requireTrustedOrigin);
router.use(authenticate);
router.use(requireBusinessWorkspace);

router.get("/", getBusinessProfile);

router.patch("/", updateBusinessProfile);

export default router;