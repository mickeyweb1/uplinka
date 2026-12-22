import mongoose from "mongoose";
import Job from "../models/Job.js";
import JobApplication from "../models/JobApplication.js";

const cleanText = (value, max = 3000) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

function canManageWorkspace(workspace, userId) {
  if (workspace.owner.toString() === userId.toString()) {
    return true;
  }

  const member = workspace.members?.find(
    (item) => item.user.toString() === userId.toString()
  );

  return ["owner", "admin"].includes(member?.role);
}

function isValidWebUrl(value) {
  if (!value) return true;

  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
}

function serializeJob(job, fallbackBusinessName = "") {
  const workspace = job.workspace;

  return {
    id: job._id.toString(),
    title: job.title,
    category: job.category,
    employmentType: job.employmentType,
    workplaceType: job.workplaceType,
    location: job.location,
    salary: job.salary,
    description: job.description,
    responsibilities: job.responsibilities,
    requirements: job.requirements,
    applicationDeadline: job.applicationDeadline,
    status: job.status,
    businessName:
      workspace?.businessProfile?.businessName ||
      workspace?.name ||
      fallbackBusinessName ||
      "",
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}

function serializeApplication(application) {
  const job = application.job;
  const workspace = application.workspace;
  const applicant = application.applicant;

  return {
    id: application._id.toString(),
    jobId: job?._id?.toString() || application.job?.toString() || "",
    jobTitle: job?.title || "",
    jobLocation: job?.location || "",
    jobStatus: job?.status || "",
    businessName:
      workspace?.businessProfile?.businessName ||
      workspace?.name ||
      application.business?.name ||
      "",
    applicantName: applicant?.name || "",
    applicantEmail: applicant?.email || "",
    applicantPhone: applicant?.profile?.phone || "",
    applicantSkills: applicant?.profile?.skills || "",
    coverLetter: application.coverLetter,
    resumeUrl: application.resumeUrl,
    portfolioUrl: application.portfolioUrl,
    status: application.status,
    reviewNote: application.reviewNote,
    reviewedAt: application.reviewedAt,
    createdAt: application.createdAt,
  };
}

// BUSINESS: CREATE A JOB
export const createJob = async (req, res) => {
  try {
    if (!canManageWorkspace(req.workspace, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You cannot manage jobs for this workspace.",
      });
    }

    const title = cleanText(req.body?.title, 120);
    const category = cleanText(req.body?.category, 80);
    const employmentType = cleanText(req.body?.employmentType, 30);
    const workplaceType = cleanText(req.body?.workplaceType, 20);
    const location = cleanText(req.body?.location, 150);
    const salary = cleanText(req.body?.salary, 100) || "Negotiable";
    const description = cleanText(req.body?.description, 5000);
    const responsibilities = cleanText(req.body?.responsibilities, 4000);
    const requirements = cleanText(req.body?.requirements, 4000);
    const applicationDeadline = new Date(req.body?.applicationDeadline);

    const validEmploymentTypes = [
      "full_time",
      "part_time",
      "contract",
      "internship",
      "temporary",
    ];

    const validWorkplaceTypes = ["onsite", "hybrid", "remote"];

    if (
      !title ||
      !category ||
      !description ||
      !requirements ||
      !location
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete all required job details.",
      });
    }

    if (!validEmploymentTypes.includes(employmentType)) {
      return res.status(400).json({
        success: false,
        message: "Select a valid employment type.",
      });
    }

    if (!validWorkplaceTypes.includes(workplaceType)) {
      return res.status(400).json({
        success: false,
        message: "Select a valid workplace type.",
      });
    }

    if (
      Number.isNaN(applicationDeadline.getTime()) ||
      applicationDeadline <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Choose a future application deadline.",
      });
    }

    const job = await Job.create({
      owner: req.user._id,
      workspace: req.workspace._id,
      title,
      category,
      employmentType,
      workplaceType,
      location,
      salary,
      description,
      responsibilities,
      requirements,
      applicationDeadline,
      status: "open",
    });

    return res.status(201).json({
      success: true,
      message: "Job published successfully.",
      job: serializeJob(
        job,
        req.workspace.businessProfile?.businessName || req.workspace.name
      ),
    });
  } catch (error) {
    console.error("Create job error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to publish this job.",
    });
  }
};

// BUSINESS: GET JOBS FOR THE ACTIVE WORKSPACE
export const getBusinessJobs = async (req, res) => {
  try {
    const jobs = await Job.find({
  workspace: req.workspace._id,
})
      .populate("workspace", "name businessProfile")
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      jobs: jobs.map((job) => serializeJob(job)),
    });
  } catch (error) {
    console.error("Get business jobs error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load your jobs.",
    });
  }
};

// INDIVIDUAL: DISCOVER OPEN JOBS
export const getAvailableJobs = async (req, res) => {
  try {
    const now = new Date();

    const jobs = await Job.find({
      owner: { $ne: req.user._id },
      status: "open",
      applicationDeadline: { $gt: now },
    })
      .populate("workspace", "name businessProfile")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.json({
      success: true,
      jobs: jobs.map((job) => serializeJob(job)),
    });
  } catch (error) {
    console.error("Get available jobs error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load available jobs.",
    });
  }
};

// INDIVIDUAL: APPLY FOR A JOB
export const applyForJob = async (req, res) => {
  try {
    const jobId = cleanText(req.body?.jobId, 40);
    const coverLetter = cleanText(req.body?.coverLetter, 3000);
    const resumeUrl = cleanText(req.body?.resumeUrl, 1000);
    const portfolioUrl = cleanText(req.body?.portfolioUrl, 1000);

    if (!mongoose.isValidObjectId(jobId)) {
      return res.status(400).json({
        success: false,
        message: "Select a valid job.",
      });
    }

    if (coverLetter.length < 20) {
      return res.status(400).json({
        success: false,
        message: "Your cover letter must contain at least 20 characters.",
      });
    }

    if (!isValidWebUrl(resumeUrl) || !isValidWebUrl(portfolioUrl)) {
      return res.status(400).json({
        success: false,
        message: "Resume and portfolio links must be valid HTTP or HTTPS URLs.",
      });
    }

    const job = await Job.findOne({
      _id: jobId,
      status: "open",
      applicationDeadline: { $gt: new Date() },
    }).select("_id owner workspace");

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "This job is unavailable or its application deadline has passed.",
      });
    }

    if (job.owner.toString() === req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You cannot apply for a job posted by your own account.",
      });
    }

    const existing = await JobApplication.findOne({
      job: job._id,
      applicant: req.user._id,
    });

    if (existing) {
      if (existing.status !== "rejected") {
        return res.status(409).json({
          success: false,
          message: "You have already applied for this job.",
        });
      }

      existing.coverLetter = coverLetter;
      existing.resumeUrl = resumeUrl;
      existing.portfolioUrl = portfolioUrl;
      existing.status = "pending";
      existing.reviewNote = "";
      existing.reviewedAt = null;

      await existing.save();

      return res.status(200).json({
        success: true,
        message: "Your application has been submitted again.",
      });
    }

    await JobApplication.create({
      job: job._id,
      business: job.owner,
      workspace: job.workspace,
      applicant: req.user._id,
      coverLetter,
      resumeUrl,
      portfolioUrl,
    });

    return res.status(201).json({
      success: true,
      message: "Your job application has been submitted.",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already applied for this job.",
      });
    }

    console.error("Apply for job error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to submit your job application.",
    });
  }
};

// INDIVIDUAL: GET MY JOB APPLICATIONS
export const getMyJobApplications = async (req, res) => {
  try {
    const applications = await JobApplication.find({
      applicant: req.user._id,
    })
      .populate("job", "title location salary status")
      .populate("business", "name")
      .populate("workspace", "name businessProfile")
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      applications: applications.map(serializeApplication),
    });
  } catch (error) {
    console.error("Get my job applications error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load your job applications.",
    });
  }
};

// BUSINESS: GET APPLICATIONS FOR THE ACTIVE WORKSPACE
export const getBusinessJobApplications = async (req, res) => {
  try {
    const applications = await JobApplication.find({
      workspace: req.workspace._id,
    })
      .populate("job", "title location salary status")
      .populate("applicant", "name email profile")
      .populate("workspace", "name businessProfile")
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      applications: applications.map(serializeApplication),
    });
  } catch (error) {
    console.error("Get business job applications error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load job applications.",
    });
  }
};

// BUSINESS: REVIEW A JOB APPLICATION
export const reviewJobApplication = async (req, res) => {
  try {
    const { applicationId } = req.params;

    if (!mongoose.isValidObjectId(applicationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    if (!canManageWorkspace(req.workspace, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You cannot review applications for this workspace.",
      });
    }

    const status = cleanText(req.body?.status, 20).toLowerCase();
    const reviewNote = cleanText(req.body?.reviewNote, 1000);

    const validStatuses = [
      "reviewing",
      "shortlisted",
      "accepted",
      "rejected",
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Select a valid application status.",
      });
    }

    const application = await JobApplication.findOne({
      _id: applicationId,
      workspace: req.workspace._id,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Job application not found.",
      });
    }

    if (["accepted", "rejected"].includes(application.status)) {
      return res.status(409).json({
        success: false,
        message: "This application has already received a final decision.",
      });
    }

    application.status = status;
    application.reviewNote = reviewNote;
    application.reviewedAt = new Date();

    await application.save();

    return res.json({
      success: true,
      message: `Application status updated to ${status}.`,
    });
  } catch (error) {
    console.error("Review job application error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update this application.",
    });
  }
};

// BUSINESS: CLOSE OR REOPEN A JOB
export const updateJobStatus = async (req, res) => {
  try {
    const { jobId } = req.params;
    const status = cleanText(req.body?.status, 20).toLowerCase();

    if (!mongoose.isValidObjectId(jobId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    if (!["open", "closed"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Choose open or closed.",
      });
    }
    if (!canManageWorkspace(req.workspace, req.user._id)) {
  return res.status(403).json({
    success: false,
    message: "You cannot manage jobs for this workspace.",
  });
}

    const job = await Job.findOneAndUpdate(
     {
  _id: jobId,
  workspace: req.workspace._id,
},
      { $set: { status } },
      { new: true }
    ).populate("workspace", "name businessProfile");

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found in this business workspace.",
      });
    }

    return res.json({
      success: true,
      message: status === "closed" ? "Job closed." : "Job reopened.",
      job: serializeJob(job),
    });
  } catch (error) {
    console.error("Update job status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update this job.",
    });
  }
};
