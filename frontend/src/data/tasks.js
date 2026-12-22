import { apiRequest } from "../services/api.js";

// BUSINESS
export async function getBusinessTasks() {
  const result = await apiRequest("/api/tasks/business");
  return result.tasks || [];
}

export async function getBusinessTaskSubmissions() {
  const result = await apiRequest("/api/tasks/business/submissions");
  return result.submissions || [];
}

export async function createBusinessTask(task) {
  const result = await apiRequest("/api/tasks", {
    method: "POST",
    body: JSON.stringify(task),
  });

  return result.task;
}

export async function reviewBusinessTaskSubmission(
  submissionId,
  status,
  reviewNote = ""
) {
  return apiRequest(
    `/api/tasks/submissions/${encodeURIComponent(submissionId)}/review`,
    {
      method: "PATCH",
      body: JSON.stringify({ status, reviewNote }),
    }
  );
}

// INDIVIDUAL
export async function getAvailableTasks() {
  const result = await apiRequest("/api/tasks/available");
  return result.tasks || [];
}

export async function submitTask(taskId, submission) {
  return apiRequest(
    `/api/tasks/${encodeURIComponent(taskId)}/submit`,
    {
      method: "POST",
      body: JSON.stringify(submission),
    }
  );
}

export async function getMyTaskSubmissions() {
  const result = await apiRequest("/api/tasks/my/submissions");
  return result.submissions || [];
}

export async function getMyEarnings() {
  const result = await apiRequest("/api/tasks/my/earnings");

  return {
    summary: result.summary || {
      total: 0,
      pending: 0,
      confirmed: 0,
    },
    earnings: Array.isArray(result.earnings)
      ? result.earnings
      : [],
  };
}
