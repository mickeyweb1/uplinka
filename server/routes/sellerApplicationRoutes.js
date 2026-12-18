import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";

import {
  getMySellerApplication,
  submitSellerApplication,
} from "../controllers/sellerApplicationController.js";

const router = express.Router();

const requireBusinessAccount = (req, res, next) => {
  if (req.user?.accountType !== "business") {
    return res.status(403).json({
      success: false,
      message: "Only business accounts can apply to become sellers.",
    });
  }

  next();
};

router.use(requireTrustedOrigin);
router.use(authenticate);
router.use(requireBusinessAccount);

router.get("/me", getMySellerApplication);

router.post("/", submitSellerApplication);

export default router;