import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";
import requireBusinessWorkspace from "../middleware/requireBusinessWorkspace.js";

import {
  getMySellerApplication,
  submitSellerApplication,
} from "../controllers/sellerApplicationController.js";

const router = express.Router();

router.use(requireTrustedOrigin);
router.use(authenticate);

// Every seller application belongs to the active Business workspace.
router.use(requireBusinessWorkspace);

router.get("/me", getMySellerApplication);

router.post("/", submitSellerApplication);

export default router;