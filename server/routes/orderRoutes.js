import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";
import requirePersonalWorkspace from "../middleware/requirePersonalWorkspace.js";
import requireBusinessWorkspace from "../middleware/requireBusinessWorkspace.js";

import {
  initializeCheckout,
  verifyCheckout,
  handlePaystackWebhook,
  getMyOrders,
  getBusinessOrders,
  updateBusinessOrderStatus,
} from "../controllers/orderController.js";

const router = express.Router();

// Paystack calls this endpoint directly, without a user's login cookie.
// Its signature is validated inside the controller.
router.post("/webhook", handlePaystackWebhook);

// Customer and business endpoints.
router.use(requireTrustedOrigin);
router.use(authenticate);

router.post(
  "/checkout",
  requirePersonalWorkspace,
  initializeCheckout
);

router.post(
  "/verify",
  requirePersonalWorkspace,
  verifyCheckout
);

router.get(
  "/my",
  requirePersonalWorkspace,
  getMyOrders
);

router.get(
  "/business",
  requireBusinessWorkspace,
  getBusinessOrders
);

router.patch(
  "/business/:orderId/status",
  requireBusinessWorkspace,
  updateBusinessOrderStatus
);

export default router;
