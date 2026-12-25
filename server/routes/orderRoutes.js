import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";
import requireBuyerWorkspace from "../middleware/requireBuyerWorkspace.js";
import requireBusinessWorkspace from "../middleware/requireBusinessWorkspace.js";

import {
  initializeCheckout,
  verifyCheckout,
  handlePaystackWebhook,
  getMyOrders,
  getBusinessOrders,
  updateBusinessOrderStatus,
  requestOrderCancellation,
  reviewOrderCancellation,
} from "../controllers/orderController.js";

const router = express.Router();

// Paystack webhook: no user login cookie is supplied.
router.post("/webhook", handlePaystackWebhook);

router.use(requireTrustedOrigin);
router.use(authenticate);

// Buyers can purchase from either Personal or Business workspace.
router.post(
  "/checkout",
  requireBuyerWorkspace,
  initializeCheckout
);

router.post(
  "/verify",
  requireBuyerWorkspace,
  verifyCheckout
);

router.get("/my", getMyOrders);

router.post(
  "/my/:orderId/cancel",
  requestOrderCancellation
);

router.patch(
  "/business/:orderId/cancellation",
  requireBusinessWorkspace,
  reviewOrderCancellation
);
// Seller-side order management remains Business-only.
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
