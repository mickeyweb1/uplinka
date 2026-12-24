import mongoose from "mongoose";
import Task from "../models/Task.js";
import TaskSubmission from "../models/TaskSubmission.js";
import Earning from "../models/Earning.js";

const cleanText = (value, max = 2000) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const canManageWorkspace = (workspace, userId) => {
  if (workspace.owner.toString() === userId.toString()) return true;

  const member = workspace.members?.find(
    (item) => item.user.toString() === userId.toString()
  );

  return ["owner", "admin"].includes(member?.role);
};

const serializeTask = (task) => ({
  id: task._id.toString(),
  title: task.title,
  description: task.description,
  instructions: task.instructions,
  reward: task.reward,
  slots: task.slots,
  deadline: task.deadline,
  status: task.status,
  businessName: task.owner?.name || "",
  createdAt: task.createdAt,
});

const serializeSubmission = (item) => ({
  id: item._id.toString(),
  taskId: item.task?._id?.toString() || item.task?.toString(),
  taskTitle: item.task?.title || "",
  reward: item.task?.reward || 0,
  applicantName: item.applicant?.name || "",
  businessName: item.business?.name || "",
  message: item.message,
  evidenceUrl: item.evidenceUrl,
  status: item.status,
  reviewNote: item.reviewNote,
  reviewedAt: item.reviewedAt,
  createdAt: item.createdAt,
});

// BUSINESS: CREATE TASK
export const createTask = async (req, res) => {
  try {
    if (!canManageWorkspace(req.workspace, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You cannot manage tasks for this workspace.",
      });
    }

    const title = cleanText(req.body?.title, 100);
    const description = cleanText(req.body?.description, 2000);
    const instructions = cleanText(req.body?.instructions, 3000);
    const reward = Number(req.body?.reward);
    const slots = Number(req.body?.slots);
    const deadline = new Date(req.body?.deadline);

    if (!title || !description || !instructions) {
      return res.status(400).json({
        success: false,
        message: "Complete all required task details.",
      });
    }

    if (!Number.isFinite(reward) || reward < 1) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid reward amount.",
      });
    }

    if (!Number.isInteger(slots) || slots < 1 || slots > 10000) {
      return res.status(400).json({
        success: false,
        message: "Slots must be a whole number between 1 and 10,000.",
      });
    }

    if (Number.isNaN(deadline.getTime()) || deadline <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Choose a future deadline.",
      });
    }

    const task = await Task.create({
      owner: req.user._id,
      workspace: req.workspace._id,
      title,
      description,
      instructions,
      reward,
      slots,
      deadline,
      status: "open",
    });

    return res.status(201).json({
      success: true,
      message: "Task created successfully.",
      task: serializeTask(task),
    });
  } catch (error) {
    console.error("Create task error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to create this task.",
    });
  }
};

// BUSINESS: GET TASKS IN ACTIVE WORKSPACE
export const getBusinessTasks = async (req, res) => {
  try {
    const tasks = await Task.find({
      owner: req.user._id,
      workspace: req.workspace._id,
    })
      .populate("owner", "name")
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      tasks: tasks.map(serializeTask),
    });
  } catch (error) {
    console.error("Get business tasks error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load business tasks.",
    });
  }
};

// PUBLIC TO AUTHENTICATED INDIVIDUALS: DISCOVER OPEN TASKS
export const getAvailableTasks = async (req, res) => {
  try {
    const search = String(req.query.q || "")
      .trim()
      .slice(0, 100);

    const taskFilter = {
      owner: { $ne: req.user._id },
      status: "open",
      deadline: { $gt: new Date() },
    };

    if (search) {
      const searchRegex = new RegExp(escapeRegex(search), "i");

      taskFilter.$or = [
        { title: searchRegex },
        { description: searchRegex },
      ];
    }

    const tasks = await Task.find(taskFilter)
      .populate("owner", "name")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const taskIds = tasks.map((task) => task._id);

    const counts = await TaskSubmission.aggregate([
      { $match: { task: { $in: taskIds }, status: { $in: ["pending", "approved"] } } },
      { $group: { _id: "$task", count: { $sum: 1 } } },
    ]);

    const countMap = new Map(
      counts.map((item) => [item._id.toString(), item.count])
    );

    const available = tasks
      .filter((task) => (countMap.get(task._id.toString()) || 0) < task.slots)
      .map(serializeTask);

    return res.json({ success: true, tasks: available });
  } catch (error) {
    console.error("Get available tasks error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load available tasks.",
    });
  }
};

// INDIVIDUAL: SUBMIT WORK
export const submitTask = async (req, res) => {
  try {
    const taskId = req.params.taskId;

    if (!mongoose.isValidObjectId(taskId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    const task = await Task.findOne({
      _id: taskId,
      status: "open",
      deadline: { $gt: new Date() },
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "This task is unavailable or its deadline has passed.",
      });
    }

    if (task.owner.toString() === req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You cannot submit work for your own task.",
      });
    }

    const count = await TaskSubmission.countDocuments({
      task: task._id,
      status: { $in: ["pending", "approved"] },
    });

    if (count >= task.slots) {
      return res.status(409).json({
        success: false,
        message: "All available slots for this task have been filled.",
      });
    }

    const message = cleanText(req.body?.message, 2000);
    const evidenceUrl = cleanText(req.body?.evidenceUrl, 1000);

    if (!message && !evidenceUrl) {
      return res.status(400).json({
        success: false,
        message: "Provide a description or evidence of your work.",
      });
    }

    if (evidenceUrl) {
      try {
        const parsed = new URL(evidenceUrl);
        if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
      } catch {
        return res.status(400).json({
          success: false,
          message: "Evidence link must be a valid HTTP or HTTPS URL.",
        });
      }
    }

    const submission = await TaskSubmission.create({
      task: task._id,
      business: task.owner,
      workspace: task.workspace,
      applicant: req.user._id,
      message,
      evidenceUrl,
    });

    return res.status(201).json({
      success: true,
      message: "Your work has been submitted for review.",
      submission: {
        id: submission._id.toString(),
        taskId: task._id.toString(),
        status: submission.status,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already submitted work for this task.",
      });
    }

    console.error("Submit task error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to submit your work.",
    });
  }
};

// INDIVIDUAL: MY SUBMISSIONS
export const getMyTaskSubmissions = async (req, res) => {
  try {
    const submissions = await TaskSubmission.find({
      applicant: req.user._id,
    })
      .populate("task", "title reward")
      .populate("business", "name")
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      submissions: submissions.map(serializeSubmission),
    });
  } catch (error) {
    console.error("Get submissions error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load your submissions.",
    });
  }
};

// BUSINESS: REVIEW SUBMISSION
export const reviewTaskSubmission = async (req, res) => {
  try {
    const { submissionId } = req.params;

    if (!mongoose.isValidObjectId(submissionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid submission ID.",
      });
    }

    if (!canManageWorkspace(req.workspace, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You cannot review submissions for this workspace.",
      });
    }

    const status = cleanText(req.body?.status, 20).toLowerCase();
    const reviewNote = cleanText(req.body?.reviewNote, 1000);

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Choose approve or reject.",
      });
    }

    const submission = await TaskSubmission.findOne({
      _id: submissionId,
      workspace: req.workspace._id,
      status: "pending",
    }).populate("task", "title reward");

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Pending task submission not found.",
      });
    }

    if (status === "rejected" && reviewNote.length < 5) {
      return res.status(400).json({
        success: false,
        message: "Please provide a reason for rejecting this submission.",
      });
    }

    if (status === "approved") {
      const earning = await Earning.create({
        user: submission.applicant,
        task: submission.task._id,
        submission: submission._id,
        business: submission.business,
        workspace: submission.workspace,
        amount: submission.task.reward,
        status: "confirmed",
      });

      const updated = await TaskSubmission.findOneAndUpdate(
        { _id: submission._id, status: "pending" },
        {
          $set: {
            status: "approved",
            reviewNote,
            reviewedAt: new Date(),
          },
        },
        { new: true }
      );

      if (!updated) {
        await Earning.deleteOne({ _id: earning._id });
        return res.status(409).json({
          success: false,
          message: "This submission has already been reviewed.",
        });
      }
    } else {
      submission.status = "rejected";
      submission.reviewNote = reviewNote;
      submission.reviewedAt = new Date();
      await submission.save();
    }

    return res.json({
      success: true,
      message:
        status === "approved"
          ? "Submission approved. The earning has been recorded."
          : "Submission rejected.",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An earning has already been recorded for this submission.",
      });
    }

    console.error("Review task submission error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to review this submission.",
    });
  }
};

// BUSINESS: VIEW SUBMISSIONS
export const getBusinessTaskSubmissions = async (req, res) => {
  try {
    const submissions = await TaskSubmission.find({
      workspace: req.workspace._id,
    })
      .populate("task", "title reward")
      .populate("applicant", "name")
      .populate("business", "name")
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      submissions: submissions.map(serializeSubmission),
    });
  } catch (error) {
    console.error("Get business submissions error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load task submissions.",
    });
  }
};

// INDIVIDUAL: EARNINGS HISTORY
export const getMyEarnings = async (req, res) => {
  try {
    const earnings = await Earning.find({
      user: req.user._id,
    })
      .populate("task", "title")
      .populate("business", "name")
      .sort({ createdAt: -1 })
      .lean();

    const total = earnings.reduce((sum, item) => sum + item.amount, 0);

    return res.json({
      success: true,
      summary: {
        total,
        pending: earnings
          .filter((item) => item.status === "pending")
          .reduce((sum, item) => sum + item.amount, 0),
        confirmed: earnings
          .filter((item) => item.status === "confirmed")
          .reduce((sum, item) => sum + item.amount, 0),
      },
      earnings: earnings.map((item) => ({
        id: item._id.toString(),
        taskTitle: item.task?.title || "Paid task",
        businessName: item.business?.name || "",
        amount: item.amount,
        status: item.status,
        createdAt: item.createdAt,
      })),
    });
  } catch (error) {
    console.error("Get earnings error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load your earnings.",
    });
  }
};
