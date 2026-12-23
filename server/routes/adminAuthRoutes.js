import express from "express";
import { rateLimit } from "express-rate-limit";

import {
  loginAdmin,
  logoutAdmin,
  getCurrentAdmin,
} from "../controllers/adminAuthController.js";

import authenticate from "../middleware/authenticate.js";
import requireAdmin from "../middleware/requireAdmin.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";

const router = express.Router();
router.use(requireTrustedOrigin);


// Limit repeated login attempts.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 16,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Try again later.",
  },
});

// POST /api/admin/auth/login
router.post("/login", loginLimiter, loginAdmin);

// POST /api/admin/auth/logout
router.post("/logout", logoutAdmin);

// GET /api/admin/auth/me
router.get("/me", authenticate, requireAdmin, getCurrentAdmin);

export default router;