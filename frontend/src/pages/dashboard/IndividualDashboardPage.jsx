import { Link } from 'react-router-dom'
import {
  Megaphone,
  ClipboardList,
  Wallet,
  Bookmark,
  ArrowRight,
  Briefcase,
  Compass,
  Clock,
} from 'lucide-react'

const statistics = [
  {
    label: 'Active promotions',
    value: '0',
    note: 'Your active promotions',
    icon: Megaphone,
  },
  {
    label: 'Pending tasks',
    value: '0',
    note: 'Tasks awaiting completion',
    icon: ClipboardList,
  },
  {
    label: 'Total earnings',
    value: '₦0.00',
    note: 'Your recorded earnings',
    icon: Wallet,
  },
  {
    label: 'Saved opportunities',
    value: '0',
    note: 'Opportunities saved',
    icon: Bookmark,
  },
]


const quickActions = [
  {
    title: 'Discover opportunities',
    description:
      'Browse product promotions, services and business referral opportunities.',
    icon: Compass,
    to: '/dashboard/individual/discover',
  },
  {
    title: 'Manage my promotions',
    description:
      'Review the promotional opportunities you have saved.',
    icon: Megaphone,
    to: '/dashboard/individual/promotions',
  },
  {
    title: 'Tasks & Earnings',
    description:
      'Explore paid tasks and review your earnings activity.',
    icon: Wallet,
    to: '/dashboard/individual/tasks-earnings',
  },
]


function IndividualDashboardPage() {
  return (
    <div className="individual-dashboard">

      {/* WELCOME SECTION */}

      <section className="dashboard-welcome">
        <div>
          <p className="dashboard-eyebrow">
            YOUR WORKSPACE
          </p>

          <h2>Welcome to Uplinka.</h2>

          <p>
            Manage your promotions, discover opportunities,
            complete paid tasks and keep track of your activities.
          </p>
        </div>

        <div className="dashboard-welcome__badge">
          Individual account
        </div>
      </section>


      {/* PREVIEW NOTICE */}

      <div className="dashboard-preview-notice">
        <span className="dashboard-preview-notice__dot" />

        <p>
          Dashboard preview: account activity and earnings will
          be connected when the backend is implemented.
        </p>
      </div>


      {/* STATISTICS */}

      <section className="dashboard-section">
        <div className="dashboard-section__heading">
          <div>
            <h2>Account overview</h2>
            <p>A quick look at your Uplinka activity.</p>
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

                <h3>{stat.value}</h3>

                <p>{stat.note}</p>
              </article>
            )
          })}
        </div>
      </section>


      {/* QUICK ACTIONS */}

      <section className="dashboard-section">
        <div className="dashboard-section__heading">
          <div>
            <h2>Explore Uplinka</h2>
            <p>Choose what you would like to do next.</p>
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
                  Explore
                  <ArrowRight size={16} />
                </span>
              </Link>
            )
          })}
        </div>
      </section>


      {/* RECENT ACTIVITY */}

      <section className="dashboard-section">
        <div className="dashboard-section__heading">
          <div>
            <h2>Recent activity</h2>
            <p>Keep track of what's happening in your account.</p>
          </div>
        </div>

        <div className="dashboard-empty-state">
          <div className="dashboard-empty-state__icon">
            <Clock size={25} />
          </div>

          <h3>No recent activity yet</h3>

          <p>
            Your promotions, tasks, referrals and other account
            activities will appear here.
          </p>

          <Link to="/opportunities" className="button">
            Discover opportunities
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>

    </div>
  )
}

export default IndividualDashboardPage
