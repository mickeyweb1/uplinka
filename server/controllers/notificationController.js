import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import jwt from "jsonwebtoken";

// ISSUE A SHORT-LIVED TICKET FOR THE SOCKET CONNECTION
export const createNotificationSocketTicket = async (req, res) => {
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication service is unavailable.",
      });
    }

    const ticket = jwt.sign(
      {
        sub: req.user._id.toString(),
        purpose: "notification_socket",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "60s",
        issuer: "uplinka",
        audience: "uplinka-notifications",
        algorithm: "HS256",
      }
    );

    return res.status(200).json({
      success: true,
      ticket,
    });
  } catch (error) {
    console.error("Socket ticket error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to establish live notifications.",
    });
  }
};

function getNotificationScope(req) {
  const filter = {
    recipient: req.user._id,
  };

  if (req.workspace.type === "business") {
    filter.$or = [
      { workspace: req.workspace._id },
      { workspace: null },
    ];
  } else {
    filter.workspace = null;
  }

  return filter;
}

// GET NOTIFICATIONS
export const getNotifications = async (req, res) => {
  try {
    const scope = getNotificationScope(req);

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(scope)
        .sort({ createdAt: -1 })
        .limit(40)
        .lean(),

      Notification.countDocuments({
        ...scope,
        readAt: null,
      }),
    ]);

    return res.status(200).json({
      success: true,
      unreadCount,
      notifications: notifications.map((item) => ({
        id: item._id.toString(),
        type: item.type,
        title: item.title,
        message: item.message,
        href: item.href,
        readAt: item.readAt,
        createdAt: item.createdAt,
      })),
    });
  } catch (error) {
    console.error("Get notifications error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load notifications.",
    });
  }
};

// MARK ONE AS READ
export const markNotificationRead = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.notificationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification.",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      {
        ...getNotificationScope(req),
        _id: req.params.notificationId,
      },
      {
        $set: { readAt: new Date() },
      },
      { new: true }
    ).lean();

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read.",
    });
  } catch (error) {
    console.error("Mark notification read error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update notification.",
    });
  }
};

// MARK ALL AS READ
export const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      {
        ...getNotificationScope(req),
        readAt: null,
      },
      {
        $set: { readAt: new Date() },
      }
    );

    return res.status(200).json({
      success: true,
      message: "Notifications marked as read.",
    });
  } catch (error) {
    console.error("Mark all notifications read error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update notifications.",
    });
  }
};
