import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";
import requireBusinessWorkspace from "../middleware/requireBusinessWorkspace.js";
import requirePersonalWorkspace from "../middleware/requirePersonalWorkspace.js";

import {
  createTask,
  getBusinessTasks,
  getAvailableTasks,
  submitTask,
  getMyTaskSubmissions,
  reviewTaskSubmission,
  getBusinessTaskSubmissions,
  getMyEarnings,
} from "../controllers/taskController.js";

const router = express.Router();

router.use(requireTrustedOrigin);
router.use(authenticate);

// INDIVIDUAL ROUTES
router.get(
  "/available",
  requirePersonalWorkspace,
  getAvailableTasks
);

router.get(
  "/my/submissions",
  requirePersonalWorkspace,
  getMyTaskSubmissions
);

router.get(
  "/my/earnings",
  requirePersonalWorkspace,
  getMyEarnings
);

router.post(
  "/:taskId/submit",
  requirePersonalWorkspace,
  submitTask
);

// BUSINESS ROUTES
router.get(
  "/business",
  requireBusinessWorkspace,
  getBusinessTasks
);

router.get(
  "/business/submissions",
  requireBusinessWorkspace,
  getBusinessTaskSubmissions
);

router.post(
  "/",
  requireBusinessWorkspace,
  createTask
);

router.patch(
  "/submissions/:submissionId/review",
  requireBusinessWorkspace,
  reviewTaskSubmission
);

export default router;
