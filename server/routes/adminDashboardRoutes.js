import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireAdmin from "../middleware/requireAdmin.js";

import {
  getAdminOverview,
  getAdminUsers,
} from "../controllers/adminDashboardController.js";

const router = express.Router();

// All dashboard routes require administrator authentication.
router.use(authenticate, requireAdmin);

// GET /api/admin/dashboard/overview
router.get("/overview", getAdminOverview);

// GET /api/admin/dashboard/users
router.get("/users", getAdminUsers);

export default router;