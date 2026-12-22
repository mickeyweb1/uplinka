import mongoose from "mongoose";
import Job from "../models/Job.js";
import JobApplication from "../models/JobApplication.js";
import { randomUUID } from "node:crypto";
import { getCloudinary } from "../config/cloudinary.js";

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

function validateApplicationQuestions(input) {
  if (input === undefined) {
    return { questions: [] };
  }

  if (!Array.isArray(input) || input.length > 15) {
    return {
      error: "A job can have a maximum of 15 application questions.",
    };
  }

  const questions = [];

  for (const item of input) {
    const question = cleanText(item?.question, 300);
    const type = cleanText(item?.type, 20).toLowerCase();
    const required = item?.required === true;

    if (!question) {
      return { error: "Every application question needs a question title." };
    }

    if (!["objective", "theory", "file"].includes(type)) {
      return { error: "Choose a valid application question type." };
    }

    let options = [];

    if (type === "objective") {
      if (!Array.isArray(item?.options)) {
        return {
          error: "Objective questions need answer options.",
        };
      }

      options = item.options
        .map((option) => cleanText(option, 150))
        .filter(Boolean);

      if (options.length < 2 || options.length > 8) {
        return {
          error: "Objective questions need between 2 and 8 options.",
        };
      }

      const uniqueOptions = new Set(
        options.map((option) => option.toLowerCase())
      );

      if (uniqueOptions.size !== options.length) {
        return {
          error: "Objective question options must be unique.",
        };
      }
    }

    questions.push({
      question,
      type,
      options,
      required,
    });
  }

  return { questions };
}

function validateUploadedQuestionFile(fileUrl, filePublicId, userId) {
  if (!fileUrl || !filePublicId) return false;

  try {
    const parsed = new URL(fileUrl);
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;

    if (
      parsed.protocol !== "https:" ||
      parsed.hostname !== "res.cloudinary.com" ||
      !cloudName ||
      !parsed.pathname.startsWith(`/${cloudName}/`)
    ) {
      return false;
    }

    const expectedFolder = `uplinka/job-applications/${userId}/`;

    return filePublicId.startsWith(expectedFolder);
  } catch {
    return false;
  }
}

function validateApplicationAnswers(jobQuestions, submittedAnswers, userId) {
  if (!Array.isArray(submittedAnswers)) {
    return { error: "Application answers must be an array." };
  }

  if (submittedAnswers.length > 15) {
    return { error: "Too many application answers were submitted." };
  }

  const answerMap = new Map();

  for (const item of submittedAnswers) {
    const questionId = cleanText(item?.questionId, 40);

    if (!questionId || answerMap.has(questionId)) {
      return { error: "An application question was answered more than once." };
    }

    answerMap.set(questionId, item);
  }

  const validIds = new Set(
    jobQuestions.map((question) => question._id.toString())
  );

  for (const questionId of answerMap.keys()) {
    if (!validIds.has(questionId)) {
      return { error: "An unknown application question was submitted." };
    }
  }

  const answers = [];

  for (const question of jobQuestions) {
    const questionId = question._id.toString();
    const submitted = answerMap.get(questionId);

    if (!submitted) {
      if (question.required) {
        return {
          error: `Please answer: ${question.question}`,
        };
      }

      continue;
    }

    if (question.type === "objective") {
      const answer = cleanText(submitted.answer, 150);

      if (!answer) {
        if (question.required) {
          return { error: `Please answer: ${question.question}` };
        }
        continue;
      }

      if (!question.options.includes(answer)) {
        return {
          error: `Choose a valid option for: ${question.question}`,
        };
      }

      answers.push({
        questionId,
        questionText: question.question,
        type: "objective",
        answer,
      });
    }

    if (question.type === "theory") {
      const answer = cleanText(submitted.answer, 4000);

      if (!answer) {
        if (question.required) {
          return { error: `Please answer: ${question.question}` };
        }
        continue;
      }

      answers.push({
        questionId,
        questionText: question.question,
        type: "theory",
        answer,
      });
    }

    if (question.type === "file") {
      const fileUrl = cleanText(submitted.fileUrl, 1500);
      const fileName = cleanText(submitted.fileName, 255);
      const filePublicId = cleanText(submitted.filePublicId, 500);

      if (!fileUrl || !filePublicId) {
        if (question.required) {
          return {
            error: `Please upload a file for: ${question.question}`,
          };
        }
        continue;
      }

      if (
        !fileName ||
        !validateUploadedQuestionFile(fileUrl, filePublicId, userId)
      ) {
        return {
          error: `The uploaded file for "${question.question}" is invalid. Please upload it again.`,
        };
      }

      answers.push({
        questionId,
        questionText: question.question,
        type: "file",
        answer: "",
        fileUrl,
        fileName,
        filePublicId,
      });
    }
  }

  return { answers };
}

function hasValidJobFileSignature(file) {
  if (!Buffer.isBuffer(file?.buffer)) return false;

  const name = (file.originalname || "").toLowerCase();
  const mime = file.mimetype;
  const buffer = file.buffer;

  const extension = name.includes(".")
    ? name.split(".").pop()
    : "";

  if (extension === "pdf" && mime === "application/pdf") {
    return buffer.subarray(0, 5).toString() === "%PDF-";
  }

  if (
    ["jpg", "jpeg"].includes(extension) &&
    mime === "image/jpeg"
  ) {
    return (
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (extension === "png" && mime === "image/png") {
    return buffer
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }

  if (extension === "webp" && mime === "image/webp") {
    return (
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    );
  }

  if (extension === "doc" && mime === "application/msword") {
    return buffer
      .subarray(0, 8)
      .equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  }

  if (
    extension === "docx" &&
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return buffer.subarray(0, 4).toString("hex") === "504b0304";
  }

  if (
    extension === "rtf" &&
    ["application/rtf", "text/rtf"].includes(mime)
  ) {
    return buffer.subarray(0, 5).toString("ascii") === "{\\rtf";
  }

  if (extension === "txt" && mime === "text/plain") {
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(buffer);
      return !buffer.includes(0);
    } catch {
      return false;
    }
  }

  return false;
}

// INDIVIDUAL: UPLOAD A FILE FOR A JOB APPLICATION QUESTION
export const uploadJobApplicationFile = async (req, res) => {
  try {
    if (!hasValidJobFileSignature(req.file)) {
      return res.status(400).json({
        success: false,
        message: "The file content does not match a supported file type.",
      });
    }

    const cloudinary = getCloudinary();

    const safeName = (req.file.originalname || "application-file")
      .replace(/\\/g, "/")
      .split("/")
      .pop()
      .replace(/[\r\n\t]/g, "")
      .slice(0, 255);

    const resourceType = req.file.mimetype.startsWith("image/")
  ? "image"
  : "raw";

const extension = safeName.split(".").pop().toLowerCase();

const publicId =
  resourceType === "raw"
    ? `${randomUUID()}.${extension}`
    : randomUUID();

const uploaded = await new Promise((resolve, reject) => {
  const stream = cloudinary.uploader.upload_stream(
    {
      folder: `uplinka/job-applications/${req.user._id}`,
      resource_type: resourceType,
      public_id: publicId,
      overwrite: false,
      filename_override: safeName,
    },
    (error, result) => {
      if (error) reject(error);
      else resolve(result);
    }
  );

  stream.end(req.file.buffer);
});

    if (!uploaded?.secure_url || !uploaded?.public_id) {
      throw new Error("Cloudinary did not return the uploaded file.");
    }

    return res.status(201).json({
      success: true,
      message: "Application file uploaded successfully.",
      fileUrl: uploaded.secure_url,
      fileName: safeName,
      filePublicId: uploaded.public_id,
    });
  } catch (error) {
    console.error("Job application file upload error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Unable to upload this file. Please try again.",
    });
  }
};

function serializeJob(job, fallbackBusinessName = "") {
  const workspace = job.workspace;

  return {
    id: job._id.toString(),
    title: job.title,
    category: job.category,
    employmentType: job.employmentType,
    workplaceType: job.workplaceType,
    applicationQuestions: (job.applicationQuestions || []).map((question) => ({
  id: question._id.toString(),
  question: question.question,
  type: question.type,
  options: question.options || [],
  required: Boolean(question.required),
})),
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
    answers: (application.answers || []).map((answer) => ({
  questionId: answer.questionId,
  questionText: answer.questionText,
  type: answer.type,
  answer: answer.answer || "",
  fileUrl: answer.fileUrl || "",
  fileName: answer.fileName || "",
})),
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

    const questionnaire = validateApplicationQuestions(
  req.body?.applicationQuestions
);

if (questionnaire.error) {
  return res.status(400).json({
    success: false,
    message: questionnaire.error,
  });
}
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
      applicationQuestions: questionnaire.questions,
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
    });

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

    const answerValidation = validateApplicationAnswers(
      job.applicationQuestions || [],
      req.body?.answers || [],
      req.user._id.toString()
    );

    if (answerValidation.error) {
      return res.status(400).json({
        success: false,
        message: answerValidation.error,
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
      existing.answers = answerValidation.answers;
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
      answers: answerValidation.answers,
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
