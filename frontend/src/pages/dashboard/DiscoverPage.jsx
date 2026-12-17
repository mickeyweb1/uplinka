
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bookmark,
  Check,
  Compass,
  Handshake,
  Info,
  Search,
  ShoppingBag,
  Store,
} from 'lucide-react'

import {
  demoOpportunities,
  getSavedOpportunityIds,
  saveOpportunity,
} from '../../data/individualOpportunities.js'

const categories = [
  { label: 'All opportunities', value: 'all' },
  { label: 'Products', value: 'products' },
  { label: 'Services', value: 'services' },
  { label: 'Referrals', value: 'referrals' },
]

const categoryIcons = {
  products: ShoppingBag,
  services: Store,
  referrals: Handshake,
}

function DiscoverPage() {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  const [savedIds, setSavedIds] = useState(
    () => getSavedOpportunityIds()
  )
  const [notice, setNotice] = useState('')

  const filteredOpportunities = demoOpportunities.filter(
    (opportunity) => {
      const matchesCategory =
        activeCategory === 'all' ||
        opportunity.category === activeCategory

      const searchText = [
        opportunity.title,
        opportunity.businessName,
        opportunity.description,
        opportunity.type,
      ]
        .join(' ')
        .toLowerCase()

      const matchesSearch = searchText.includes(
        search.trim().toLowerCase()
      )

      return matchesCategory && matchesSearch
    }
  )

  function handleSave(id) {
    const updatedIds = saveOpportunity(id)

    setSavedIds(updatedIds)
    setNotice('Opportunity saved to My Promotions.')
  }

  return (
    <section className="discover-page">
      <div className="discover-heading">
        <div>
          <p className="dashboard-eyebrow">
            INDIVIDUAL WORKSPACE
          </p>

          <h2>Discover opportunities</h2>

          <p>
            Explore promotional campaigns, services and business
            referral opportunities you may be interested in.
          </p>
        </div>

        <Link
          to="/dashboard/individual/promotions"
          className="discover-saved-link"
        >
          <Bookmark size={17} />
          My Promotions
          <span>{savedIds.length}</span>
        </Link>
      </div>

      <div className="discover-preview-note">
        <Info size={19} />

        <p>
          Preview listings: these are demonstration opportunities,
          not live business campaigns. Real listings will appear
          when the marketplace is connected.
        </p>
      </div>

      <div className="discover-toolbar">
        <label className="discover-search">
          <Search size={19} />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search opportunities..."
            aria-label="Search opportunities"
          />
        </label>

        <div
          className="discover-filters"
          aria-label="Filter opportunities by category"
        >
          {categories.map((category) => (
            <button
              key={category.value}
              type="button"
              className={
                activeCategory === category.value ? 'active' : ''
              }
              aria-pressed={activeCategory === category.value}
              onClick={() => setActiveCategory(category.value)}
            >
              {category.label}
            </button>
          ))}
        </div>
      </div>

      <div className="discover-results-heading">
        <div>
          <h3>Available opportunities</h3>
          <p>
            {filteredOpportunities.length}{' '}
            {filteredOpportunities.length === 1
              ? 'opportunity'
              : 'opportunities'}{' '}
            shown
          </p>
        </div>
      </div>

      {notice && (
        <p className="discover-feedback" role="status">
          <Check size={16} />
          {notice}
        </p>
      )}

      {filteredOpportunities.length > 0 ? (
        <div className="discover-grid">
          {filteredOpportunities.map((opportunity) => {
            const Icon =
              categoryIcons[opportunity.category] || Compass

            const isSaved = savedIds.includes(opportunity.id)

            return (
              <article
                className="opportunity-card"
                key={opportunity.id}
              >
                <div className="opportunity-card__top">
                  <div className="opportunity-card__icon">
                    <Icon size={23} />
                  </div>

                  <span className="opportunity-demo-label">
                    Demo listing
                  </span>
                </div>

                <p className="opportunity-card__business">
                  {opportunity.businessName}
                </p>

                <span className="opportunity-card__category">
                  {opportunity.type}
                </span>

                <h3>{opportunity.title}</h3>

                <p className="opportunity-card__description">
                  {opportunity.description}
                </p>

                <div className="opportunity-card__reward">
                  <span>Reward model</span>
                  <strong>{opportunity.reward}</strong>
                </div>

                <div className="opportunity-card__requirements">
                  <strong>Example requirements</strong>

                  {opportunity.requirements.map((requirement) => (
                    <span key={requirement}>
                      <Check size={15} />
                      {requirement}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  className={`opportunity-card__button${
                    isSaved ? ' is-saved' : ''
                  }`}
                  disabled={isSaved}
                  onClick={() => handleSave(opportunity.id)}
                >
                  {isSaved ? (
                    <>
                      <Check size={17} />
                      Saved to My Promotions
                    </>
                  ) : (
                    <>
                      <Bookmark size={17} />
                      Save opportunity
                    </>
                  )}
                </button>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="dashboard-empty-state discover-empty">
          <div className="dashboard-empty-state__icon">
            <Search size={25} />
          </div>

          <h3>No opportunities found</h3>

          <p>
            Try another search term or choose a different category.
          </p>

          <button
            type="button"
            className="button"
            onClick={() => {
              setSearch('')
              setActiveCategory('all')
            }}
          >
            Clear filters
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </section>
  )
}

export default DiscoverPage
