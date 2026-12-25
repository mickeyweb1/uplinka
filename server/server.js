import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import authRoutes from "./routes/authRoutes.js";
import connectDatabase from "./config/database.js";
import adminAuthRoutes from "./routes/adminAuthRoutes.js";
import adminDashboardRoutes from "./routes/adminDashboardRoutes.js";
import sellerApplicationRoutes from "./routes/sellerApplicationRoutes.js";
import adminSellerApplicationRoutes from "./routes/adminSellerApplicationRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import campaignRoutes from "./routes/campaignRoutes.js";
import adminCampaignRoutes from "./routes/adminCampaignRoutes.js";
import opportunityRoutes from "./routes/opportunityRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import campaignApplicationRoutes from "./routes/campaignApplicationRoutes.js";
import workspaceRoutes from "./routes/workspaceRoutes.js";
import businessProfileRoutes from "./routes/businessProfileRoutes.js";
import storefrontRoutes from "./routes/storefrontRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import { reconcilePendingCheckouts } from "./controllers/orderController.js";
import jobRoutes from "./routes/jobRoutes.js";
import marketplaceRoutes from "./routes/marketplaceRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import { createServer } from "node:http";
import { initializeSocketServer } from "./realtime/socketServer.js";



dotenv.config();

const app = express();
const httpServer = createServer(app);

// Allowed frontend addresses
const allowedOrigins = (
  process.env.FRONTEND_URLS ||
  process.env.FRONTEND_URL ||
  "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

// CORS configuration
const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without an Origin header, such as server-to-server requests.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`CORS blocked origin: ${origin}`));
  },

  credentials: true,

  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

  allowedHeaders: ["Content-Type", "Authorization"],

  optionsSuccessStatus: 204,
};

app.use(helmet());
app.use(cors(corsOptions));

app.use(
  express.json({
    limit: "1mb",
    verify: (req, res, buffer) => {
      req.rawBody = Buffer.from(buffer);
    },
  })
);
app.use(cookieParser());

// API health check
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Uplinka API is running.",
  });
});

// Routes
app.use("/api/admin/auth", adminAuthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/business/profile", businessProfileRoutes);

app.use("/api/seller-applications", sellerApplicationRoutes);

app.use("/api/campaigns", campaignRoutes);
app.use("/api/opportunities", opportunityRoutes);
app.use("/api/campaign-applications", campaignApplicationRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin/campaigns", adminCampaignRoutes);

app.use("/api/admin/seller-applications", adminSellerApplicationRoutes);
app.use("/api/admin/dashboard", adminDashboardRoutes);
app.use("/api/products", productRoutes);
app.use("/api/stores", storefrontRoutes);
app.use("/api/marketplace", marketplaceRoutes);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from .env");
  }

  await connectDatabase();

  // Periodically reconcile unresolved marketplace payments.
let reconciliationRunning = false;

const runCheckoutReconciliation = async () => {
  if (reconciliationRunning) return;

  reconciliationRunning = true;

  try {
    await reconcilePendingCheckouts();
  } catch (error) {
    console.error(
      "Checkout reconciliation process error:",
      error.message
    );
  } finally {
    reconciliationRunning = false;
  }
};

// Run once at startup, then every minute.
const reconciliationTimer = setInterval(
  runCheckoutReconciliation,
  60 * 1000
);

reconciliationTimer.unref?.();

void runCheckoutReconciliation();

// Attach Socket.IO to the same HTTP server as Express.
initializeSocketServer(httpServer, allowedOrigins);

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Uplinka server running on port ${PORT}`);
  console.log("Allowed frontend origins:", allowedOrigins);
});
};

startServer().catch((error) => {
  console.error("Server startup failed:", error.message);
  process.exit(1);
});

