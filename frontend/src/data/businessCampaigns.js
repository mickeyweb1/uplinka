
const STORAGE_KEY = 'uplinka_business_campaigns_v1'

export function getBusinessCampaigns() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    const parsed = stored ? JSON.parse(stored) : []

    if (!Array.isArray(parsed)) return []

    return parsed.filter(
      (campaign) =>
        campaign &&
        typeof campaign.id === 'string' &&
        typeof campaign.productId === 'string' &&
        typeof campaign.title === 'string'
    )
  } catch {
    return []
  }
}

export function saveBusinessCampaign(campaign) {
  const currentCampaigns = getBusinessCampaigns()

  const exists = currentCampaigns.some(
    (item) => item.id === campaign.id
  )

  const updatedCampaigns = exists
    ? currentCampaigns.map((item) =>
        item.id === campaign.id ? campaign : item
      )
    : [campaign, ...currentCampaigns]

  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updatedCampaigns)
    )

    return {
      success: true,
      campaigns: updatedCampaigns,
    }
  } catch {
    return {
      success: false,
      campaigns: currentCampaigns,
    }
  }
}

export function deleteBusinessCampaign(id) {
  const currentCampaigns = getBusinessCampaigns()

  const updatedCampaigns = currentCampaigns.filter(
    (campaign) => campaign.id !== id
  )

  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updatedCampaigns)
    )

    return {
      success: true,
      campaigns: updatedCampaigns,
    }
  } catch {
    return {
      success: false,
      campaigns: currentCampaigns,
    }
  }
}
