
export const demoOpportunities = [
  {
    id: 'demo-product-promotion',
    businessName: 'Demo Retail Business',
    title: 'Everyday essentials promotion',
    category: 'products',
    type: 'Product promotion',
    description:
      'Help introduce everyday products to potential customers through your personal network and approved promotional channels.',
    reward: 'Commission on verified sales',
    requirements: [
      'Share approved product information',
      'Follow the campaign guidelines',
    ],
  },
  {
    id: 'demo-service-referral',
    businessName: 'Demo Service Business',
    title: 'Local services referral campaign',
    category: 'services',
    type: 'Service promotion',
    description:
      'Introduce people who may need a particular service to the business and help generate genuine customer enquiries.',
    reward: 'Referral reward for qualified leads',
    requirements: [
      'Refer relevant potential customers',
      'Use the approved referral process',
    ],
  },
  {
    id: 'demo-business-referral',
    businessName: 'Demo Business Network',
    title: 'Business connection opportunity',
    category: 'referrals',
    type: 'Business referral',
    description:
      'Help businesses connect with potential partners or customers through relevant professional introductions.',
    reward: 'Reward terms set by the business',
    requirements: [
      'Make relevant introductions',
      'Provide accurate referral details',
    ],
  },
]

const STORAGE_KEY = 'uplinka_saved_opportunities_v1'

export function getSavedOpportunityIds() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    const parsed = stored ? JSON.parse(stored) : []

    return Array.isArray(parsed)
      ? parsed.filter((id) => typeof id === 'string')
      : []
  } catch {
    return []
  }
}

function persistSavedOpportunityIds(ids) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
  } catch {
    // The page can still update for this session if storage is unavailable.
  }
}

export function saveOpportunity(id) {
  const currentIds = getSavedOpportunityIds()

  if (!currentIds.includes(id)) {
    currentIds.push(id)
  }

  persistSavedOpportunityIds(currentIds)

  return currentIds
}

export function removeSavedOpportunity(id) {
  const updatedIds = getSavedOpportunityIds().filter(
    (savedId) => savedId !== id
  )

  persistSavedOpportunityIds(updatedIds)

  return updatedIds
}
