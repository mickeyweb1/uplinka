import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";
import requireBuyerWorkspace from "../middleware/requireBuyerWorkspace.js";

import {
  createNotificationSocketTicket,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../controllers/notificationController.js";

const router = express.Router();

router.use(requireTrustedOrigin);
router.use(authenticate);
router.use(requireBuyerWorkspace);
router.post("/socket-ticket", createNotificationSocketTicket);
router.get("/", getNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.patch("/:notificationId/read", markNotificationRead);

export default router;
