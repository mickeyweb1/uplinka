import { apiRequest } from "../services/api.js";

const LEGACY_STORAGE_KEY = "uplinka_business_campaigns_v1";

export function getLegacyBusinessCampaignCount() {
  try {
    const stored = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];

    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

// GET CAMPAIGNS FROM MONGODB
export async function getBusinessCampaigns() {
  const result = await apiRequest("/api/campaigns");

  return Array.isArray(result.campaigns)
    ? result.campaigns
    : [];
}

// CREATE OR UPDATE CAMPAIGN
export async function saveBusinessCampaign(campaign) {
  const isEditing = Boolean(campaign.id);

  const payload = {
    productId: campaign.productId,
    title: campaign.title,
    description: campaign.description,
    rewardType: campaign.rewardType,
    rewardValue: campaign.rewardValue,
    requirements: campaign.requirements,
  };

  const endpoint = isEditing
    ? "/api/campaigns/" + encodeURIComponent(campaign.id)
    : "/api/campaigns";

  const result = await apiRequest(endpoint, {
    method: isEditing ? "PATCH" : "POST",
    body: JSON.stringify(payload),
  });

  return result.campaign;
}

// DELETE CAMPAIGN
export async function deleteBusinessCampaign(id) {
  await apiRequest(
    "/api/campaigns/" + encodeURIComponent(id),
    {
      method: "DELETE",
    }
  );

  // SUBMIT CAMPAIGN FOR ADMIN REVIEW
export async function submitBusinessCampaignForReview(id) {
  const result = await apiRequest(
    `/api/campaigns/${encodeURIComponent(id)}/submit-review`,
    {
      method: "POST",
    }
  );

  return result.campaign;
}
  return true;
}
