
import { apiRequest } from "../services/api.js";

const STORAGE_KEY = "uplinka_saved_opportunities_v1";

// Load approved active campaigns from the backend.
export async function getActiveOpportunities() {
  const result = await apiRequest("/api/opportunities");

  return Array.isArray(result.opportunities)
    ? result.opportunities
    : [];
}

// Keep saved opportunities in this browser for now.
export function getSavedOpportunityIds() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];

    return Array.isArray(parsed)
      ? parsed.filter((id) => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function persistSavedOpportunityIds(ids) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(ids)
    );
  } catch {
    // The page can still update for this session.
  }
}

export function saveOpportunity(id) {
  const currentIds = getSavedOpportunityIds();

  if (!currentIds.includes(id)) {
    currentIds.push(id);
  }

  persistSavedOpportunityIds(currentIds);

  return currentIds;
}

export function removeSavedOpportunity(id) {
  const updatedIds = getSavedOpportunityIds().filter(
    (savedId) => savedId !== id
  );

  persistSavedOpportunityIds(updatedIds);

  return updatedIds;
}
