
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  Building2,
  Clock,
  Megaphone,
  Package,
  Users,
} from 'lucide-react'
import { getBusinessProducts } from '../../data/businessProducts.js'
import { getBusinessCampaigns } from '../../data/businessCampaigns.js'

const statistics = [
  {
    label: 'Products & services',
    value: '0',
    note: 'Your published listings',
    icon: Package,
  },
  {
    label: 'Active campaigns',
    value: '0',
    note: 'Your promotional campaigns',
    icon: Megaphone,
  },
  {
    label: 'Promoters',
    value: '0',
    note: 'People connected to campaigns',
    icon: Users,
  },
  {
    label: 'Recorded sales',
    value: '₦0.00',
    note: 'Sales recorded on Uplinka',
    icon: BarChart3,
  },
]

const quickActions = [
  {
    title: 'Add a product or service',
    description:
      'Create a listing for something your business offers.',
    icon: Package,
    to: '/dashboard/business/products',
  },
  {
    title: 'Create a campaign',
    description:
      'Prepare a promotion that individuals can discover and apply to join.',
    icon: Megaphone,
    to: '/dashboard/business/campaigns',
  },
  {
    title: 'Manage promoters',
    description:
      'Review people interested in promoting your products or services.',
    icon: Users,
    to: '/dashboard/business/promoters',
  },
]

const setupSteps = [
  {
    title: 'Complete your business profile',
    description: 'Add your business information and contact details.',
    to: '/dashboard/business/profile',
  },
  {
    title: 'Add your first product or service',
    description: 'Give people something clear to discover.',
    to: '/dashboard/business/products',
  },
  {
    title: 'Create your first campaign',
    description: 'Set the promotion rules and commission structure.',
    to: '/dashboard/business/campaigns',
  },
]

function BusinessDashboardPage() {

  const productCount = getBusinessProducts().length
  const campaignCount = getBusinessCampaigns().length
  
  return (
    <div className="business-dashboard">
      <section className="business-welcome">
        <div>
          <p className="dashboard-eyebrow">
            BUSINESS WORKSPACE
          </p>

          <h2>Welcome to your business dashboard.</h2>

          <p>
            Manage your products, create promotional campaigns,
            connect with promoters and monitor your business activity.
          </p>
        </div>

        <div className="business-welcome__icon">
          <Building2 size={30} />
        </div>
      </section>

      <div className="dashboard-preview-notice">
  <span className="dashboard-preview-notice__dot" />

  <p>
    Product and campaign drafts are stored in this browser.
    Promoter applications, verified sales, commission tracking
    and payments will become available when the backend is connected.
  </p>
</div>

      <section className="dashboard-section">
        <div className="dashboard-section__heading">
          <div>
            <h2>Business overview</h2>
            <p>A summary of your Uplinka business activity.</p>
          </div>
        </div>

        <div className="dashboard-stat-grid">
          {statistics.map((stat) => {
            const Icon = stat.icon

            return (
              <article
                className="dashboard-stat-card"
                key={stat.label}
              >
                <div className="dashboard-stat-card__top">
                  <span>{stat.label}</span>

                  <div className="dashboard-stat-card__icon">
                    <Icon size={20} />
                  </div>
                </div>

  <h3>
  {stat.label === 'Products & services'
    ? productCount
    : stat.label === 'Campaign drafts'
      ? campaignCount
      : stat.value}
</h3>

<p>
  {stat.label === 'Products & services'
    ? 'Saved draft listings'
    : stat.label === 'Campaign drafts'
      ? 'Saved campaign setups'
      : stat.note}
</p>
                
              </article>
            )
          })}
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section__heading">
          <div>
            <h2>Quick actions</h2>
            <p>Start setting up your business on Uplinka.</p>
          </div>
        </div>

        <div className="dashboard-action-grid">
          {quickActions.map((action) => {
            const Icon = action.icon

            return (
              <Link
                to={action.to}
                className="dashboard-action-card"
                key={action.title}
              >
                <div className="dashboard-action-card__icon">
                  <Icon size={22} />
                </div>

                <h3>{action.title}</h3>
                <p>{action.description}</p>

                <span className="dashboard-action-card__link">
                  Open section
                  <ArrowRight size={16} />
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section__heading">
          <div>
            <h2>Business setup checklist</h2>
            <p>These are the main steps for getting started.</p>
          </div>
        </div>

        <div className="business-setup-list">
          {setupSteps.map((step, index) => (
            <Link
              to={step.to}
              className="business-setup-item"
              key={step.title}
            >
              <span className="business-setup-item__number">
                {index + 1}
              </span>

              <span className="business-setup-item__content">
                <strong>{step.title}</strong>
                <span>{step.description}</span>
              </span>

              <ArrowRight size={18} />
            </Link>
          ))}
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section__heading">
          <div>
            <h2>Recent business activity</h2>
            <p>Updates about your listings and campaigns.</p>
          </div>
        </div>

        <div className="dashboard-empty-state">
          <div className="dashboard-empty-state__icon">
            <Clock size={25} />
          </div>

          <h3>No business activity yet</h3>

          <p>
            New listings, campaign applications and recorded
            referrals will appear here when those features are connected.
          </p>
        </div>
      </section>
    </div>
  )
}

export default BusinessDashboardPage
