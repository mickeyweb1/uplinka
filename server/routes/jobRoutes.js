import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";
import requireBusinessWorkspace from "../middleware/requireBusinessWorkspace.js";
import requirePersonalWorkspace from "../middleware/requirePersonalWorkspace.js";
import handleJobApplicationFileUpload from "../middleware/uploadJobApplicationFile.js";

import {
  createJob,
  getBusinessJobs,
  getAvailableJobs,
  applyForJob,
  getMyJobApplications,
  getBusinessJobApplications,
  reviewJobApplication,
  updateJobStatus,
    uploadJobApplicationFile,
} from "../controllers/jobController.js";

const router = express.Router();

router.use(requireTrustedOrigin);
router.use(authenticate);
router.post(
  "/application-files",
  requirePersonalWorkspace,
  handleJobApplicationFileUpload,
  uploadJobApplicationFile
);

// INDIVIDUAL WORKSPACE
router.get(
  "/available",
  requirePersonalWorkspace,
  getAvailableJobs
);

router.get(
  "/my/applications",
  requirePersonalWorkspace,
  getMyJobApplications
);

router.post(
  "/applications",
  requirePersonalWorkspace,
  applyForJob
);

// BUSINESS WORKSPACE
router.get(
  "/business",
  requireBusinessWorkspace,
  getBusinessJobs
);

router.get(
  "/business/applications",
  requireBusinessWorkspace,
  getBusinessJobApplications
);

router.post(
  "/",
  requireBusinessWorkspace,
  createJob
);

router.patch(
  "/business/:jobId/status",
  requireBusinessWorkspace,
  updateJobStatus
);

router.patch(
  "/applications/:applicationId/review",
  requireBusinessWorkspace,
  reviewJobApplication
);

export default router;
