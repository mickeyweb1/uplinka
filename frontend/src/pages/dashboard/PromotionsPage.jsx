
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bookmark,
  Check,
  Compass,
  Handshake,
  ShoppingBag,
  Store,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'

import {
  demoOpportunities,
  getSavedOpportunityIds,
  removeSavedOpportunity,
} from '../../data/individualOpportunities.js'

const categoryIcons = {
  products: ShoppingBag,
  services: Store,
  referrals: Handshake,
}

function PromotionsPage() {
  const [savedIds, setSavedIds] = useState(
    () => getSavedOpportunityIds()
  )

  const savedOpportunities = demoOpportunities.filter(
    (opportunity) => savedIds.includes(opportunity.id)
  )

  function handleRemove(id) {
    setSavedIds(removeSavedOpportunity(id))
  }

  return (
    <section className="promotions-page">
      <div className="promotions-heading">
        <div>
          <p className="dashboard-eyebrow">
            INDIVIDUAL WORKSPACE
          </p>

          <h2>My Promotions</h2>

          <p>
            Review the promotional opportunities you have saved.
            You can remove any opportunity you are no longer
            interested in.
          </p>
        </div>

        <Link
          to="/dashboard/individual/discover"
          className="discover-saved-link"
        >
          <Compass size={17} />
          Discover more
        </Link>
      </div>

      <div className="promotions-preview-note">
        <Bookmark size={18} />

        <p>
          Saved opportunities are stored in this browser for now.
          Saving an opportunity does not mean you have joined a
          campaign or been approved by a business.
        </p>
      </div>

      <div className="promotions-summary">
        <div>
          <span>Saved opportunities</span>
          <strong>{savedOpportunities.length}</strong>
        </div>

        <div className="promotions-summary__icon">
          <Bookmark size={22} />
        </div>
      </div>

      <div className="promotions-list-heading">
        <div>
          <h3>Your saved opportunities</h3>
          <p>Opportunities you may want to review.</p>
        </div>
      </div>

      {savedOpportunities.length > 0 ? (
        <div className="promotions-list">
          {savedOpportunities.map((opportunity) => {
            const Icon =
              categoryIcons[opportunity.category] || Compass

            return (
              <article
                className="promotion-saved-card"
                key={opportunity.id}
              >
                <div className="promotion-saved-card__icon">
                  <Icon size={23} />
                </div>

                <div className="promotion-saved-card__content">
                  <div className="promotion-saved-card__labels">
                    <span>{opportunity.type}</span>
                    <span className="promotion-saved-status">
                      <Check size={13} />
                      Saved
                    </span>
                  </div>

                  <h3>{opportunity.title}</h3>

                  <p className="promotion-saved-card__business">
                    {opportunity.businessName}
                  </p>

                  <p>{opportunity.description}</p>

                  <div className="promotion-saved-card__reward">
                    Reward model: {opportunity.reward}
                  </div>
                </div>

                <button
                  type="button"
                  className="promotion-remove-button"
                  onClick={() => handleRemove(opportunity.id)}
                  aria-label={`Remove ${opportunity.title}`}
                  title="Remove saved opportunity"
                >
                  <Trash2 size={18} />
                </button>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="dashboard-empty-state promotions-empty">
          <div className="dashboard-empty-state__icon">
            <Bookmark size={25} />
          </div>

          <h3>You haven't saved any opportunities</h3>

          <p>
            Visit Discover to explore promotional opportunities.
            When you save one, it will appear here.
          </p>

          <Link
            to="/dashboard/individual/discover"
            className="button"
          >
            Explore opportunities
            <ArrowRight size={17} />
          </Link>
        </div>
      )}
    </section>
  )
}

export default PromotionsPage
