import express from "express";
import { rateLimit } from "express-rate-limit";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";

import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
} from "../controllers/authController.js";

const router = express.Router();

router.use(requireTrustedOrigin);

const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many registration attempts. Try again later.",
  },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Try again later.",
  },
});

// Register
router.post("/register", registrationLimiter, registerUser);

// Login
router.post("/login", loginLimiter, loginUser);

// Logout
router.post("/logout", logoutUser);

// Current account
router.get("/me", authenticate, getCurrentUser);

export default router;