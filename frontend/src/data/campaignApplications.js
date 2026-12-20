
import { apiRequest } from "../services/api.js";

// Individual: get my applications.
export async function getMyCampaignApplications() {
  const result = await apiRequest(
    "/api/campaign-applications/my"
  );

  return Array.isArray(result.applications)
    ? result.applications
    : [];
}

// Individual: apply to a campaign.
export async function applyToCampaign(campaignId, message = "") {
  const result = await apiRequest(
    "/api/campaign-applications",
    {
      method: "POST",
      body: JSON.stringify({
        campaignId,
        message,
      }),
    }
  );

  return result.application;
}

// Business: get applications for my campaigns.
export async function getBusinessCampaignApplications() {
  const result = await apiRequest(
    "/api/campaign-applications/business"
  );

  return Array.isArray(result.applications)
    ? result.applications
    : [];
}

// Business: approve or reject an application.
export async function reviewCampaignApplication(
  applicationId,
  status,
  reviewNote = ""
) {
  const result = await apiRequest(
    `/api/campaign-applications/${encodeURIComponent(applicationId)}/review`,
    {
      method: "PATCH",
      body: JSON.stringify({
        status,
        reviewNote,
      }),
    }
  );

  return result.application;
}
