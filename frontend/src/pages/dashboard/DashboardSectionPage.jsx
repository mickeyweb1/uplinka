import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Construction } from 'lucide-react'

const sectionInformation = {
  discover: {
    title: 'Discover opportunities',
    description:
      'Find products, services and opportunities available on Uplinka.',
  },

  promotions: {
    title: 'My Promotions',
    description:
      'Manage the products and services you promote.',
  },

  'paid-tasks': {
    title: 'Paid Tasks',
    description:
      'Explore and manage tasks published by businesses.',
  },

  jobs: {
    title: 'Jobs',
    description:
      'Discover job opportunities and manage your applications.',
  },

  earnings: {
    title: 'Earnings',
    description:
      'View your commissions, task payments and earnings history.',
  },

  profile: {
    title: 'My Profile',
    description:
      'Manage your personal information and professional profile.',
  },

  settings: {
    title: 'Settings',
    description:
      'Manage your account preferences and security settings.',
  },
}

function DashboardSectionPage() {
  const { section } = useParams()

  const page = sectionInformation[section] || {
    title: 'Dashboard section',
    description: 'This section is part of your Uplinka workspace.',
  }

  return (
    <section className="dashboard-placeholder-page">
      <div className="dashboard-placeholder-page__heading">
        <p className="dashboard-eyebrow">
          INDIVIDUAL WORKSPACE
        </p>

        <h2>{page.title}</h2>

        <p>{page.description}</p>
      </div>

      <div className="dashboard-placeholder">
        <div className="dashboard-placeholder__icon">
          <Construction size={28} />
        </div>

        <span className="dashboard-placeholder__badge">
          Coming next
        </span>

        <h3>We're building this section.</h3>

        <p>
          This part of your Uplinka workspace will be available
          as we complete the dashboard features.
        </p>

        <Link
          to="/dashboard/individual"
          className="dashboard-back-link"
        >
          <ArrowLeft size={17} />
          Return to dashboard
        </Link>
      </div>
    </section>
  )
}

export default DashboardSectionPage