
import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";

import {
  getActiveOpportunities,
} from "../controllers/opportunityController.js";

const router = express.Router();

const requireIndividualAccount = (req, res, next) => {
  if (req.user?.accountType !== "individual") {
    return res.status(403).json({
      success: false,
      message: "Only individual accounts can browse opportunities.",
    });
  }

  next();
};

router.use(requireTrustedOrigin);
router.use(authenticate);
router.use(requireIndividualAccount);

router.get("/", getActiveOpportunities);

export default router;
