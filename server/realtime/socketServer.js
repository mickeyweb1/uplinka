
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

let ioInstance = null;

export function initializeSocketServer(httpServer, allowedOrigins) {
  const allowedOriginSet = new Set(allowedOrigins);

  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
      methods: ["GET", "POST"],
    },

    // Use real WebSocket transport, not periodic HTTP polling.
    transports: ["websocket"],

    // Only allow browser connections from approved frontend origins.
    allowRequest: (request, callback) => {
      const origin = (request.headers.origin || "").replace(/\/+$/, "");

      callback(null, allowedOriginSet.has(origin));
    },

    pingInterval: 25000,
    pingTimeout: 20000,
  });

  // Authenticate every new socket connection.
  ioInstance.use(async (socket, next) => {
    try {
      const ticket = socket.handshake.auth?.ticket;

      if (
        typeof ticket !== "string" ||
        !ticket ||
        !process.env.JWT_SECRET
      ) {
        throw new Error("Missing socket credentials.");
      }

      const payload = jwt.verify(
        ticket,
        process.env.JWT_SECRET,
        {
          issuer: "uplinka",
          audience: "uplinka-notifications",
          algorithms: ["HS256"],
        }
      );

      if (
        payload.purpose !== "notification_socket" ||
        !payload.sub
      ) {
        throw new Error("Invalid socket ticket.");
      }

      const user = await User.findById(payload.sub)
        .select("_id isActive role")
        .lean();

      if (
        !user ||
        !user.isActive ||
        user.role === "admin"
      ) {
        throw new Error("Account unavailable.");
      }

      socket.data.userId = user._id.toString();

      next();
    } catch {
      next(new Error("Socket authentication failed."));
    }
  });

  ioInstance.on("connection", (socket) => {
    // Each user can only receive events in their own private room.
    socket.join(`user:${socket.data.userId}`);

    console.log(
      `Notification socket connected: ${socket.data.userId}`
    );

    socket.on("disconnect", (reason) => {
      console.log(
        `Notification socket disconnected: ${reason}`
      );
    });
  });

  console.log("Uplinka notification WebSocket server ready.");

  return ioInstance;
}

// Called by the notification creation code.
export function emitNotificationToUser(userId, notification) {
  if (!ioInstance || !userId) return;

  ioInstance
    .to(`user:${userId.toString()}`)
    .emit("notification:new", notification);
}
