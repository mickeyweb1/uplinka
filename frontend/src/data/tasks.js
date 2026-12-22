import { apiRequest } from "../services/api.js";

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
    `/api/tasks/submissions/${submissionId}/review`,
    {
      method: "PATCH",
      body: JSON.stringify({ status, reviewNote }),
    }
  );
}
