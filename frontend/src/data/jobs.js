import { apiRequest } from "../services/api.js";

// BUSINESS: JOBS
export async function getBusinessJobs() {
  const result = await apiRequest("/api/jobs/business");
  return result.jobs || [];
}

export async function createBusinessJob(job) {
  const result = await apiRequest("/api/jobs", {
    method: "POST",
    body: JSON.stringify(job),
  });

  return result.job;
}

export async function updateBusinessJobStatus(jobId, status) {
  const result = await apiRequest(
    `/api/jobs/business/${encodeURIComponent(jobId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );

  return result.job;
}

export async function getBusinessJobApplications() {
  const result = await apiRequest("/api/jobs/business/applications");
  return result.applications || [];
}

export async function reviewBusinessJobApplication(
  applicationId,
  status,
  reviewNote = ""
) {
  return apiRequest(
    `/api/jobs/applications/${encodeURIComponent(applicationId)}/review`,
    {
      method: "PATCH",
      body: JSON.stringify({ status, reviewNote }),
    }
  );
}

// INDIVIDUAL: JOB DISCOVERY AND APPLICATIONS
export async function getAvailableJobs() {
  const result = await apiRequest("/api/jobs/available");
  return result.jobs || [];
}

export async function applyForJob(application) {
  return apiRequest("/api/jobs/applications", {
    method: "POST",
    body: JSON.stringify(application),
  });
}

export async function getMyJobApplications() {
  const result = await apiRequest("/api/jobs/my/applications");
  return result.applications || [];
}

// INDIVIDUAL: UPLOAD A JOB APPLICATION QUESTION FILE
export async function uploadJobApplicationFile(file) {
  const formData = new FormData();
  formData.append("file", file);

  const result = await apiRequest(
    "/api/jobs/application-files",
    {
      method: "POST",
      body: formData,
    }
  );

  return {
    fileUrl: result.fileUrl,
    fileName: result.fileName,
    filePublicId: result.filePublicId,
  };
}
