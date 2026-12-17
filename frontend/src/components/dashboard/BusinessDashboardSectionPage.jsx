
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Construction } from 'lucide-react'

const sectionInformation = {
  products: {
    title: 'Products & Services',
    description:
      'Create and manage the products and services your business offers.',
    next:
      'You will be able to add product details, descriptions, images and prices.',
  },
  campaigns: {
    title: 'Campaigns',
    description:
      'Create promotional campaigns that individuals can discover and apply to join.',
    next:
      'You will define campaign requirements, commission terms, application rules and promotional materials.',
  },
  promoters: {
    title: 'Promoters',
    description:
      'Review people who want to promote your products and services.',
    next:
      'You will be able to review applications, approve promoters and manage campaign participation.',
  },
  sales: {
    title: 'Sales & Referrals',
    description:
      'Monitor sales and referrals generated through your campaigns.',
    next:
      'You will see tracked referrals, verified sales and commission records.',
  },
  work: {
    title: 'Tasks & Jobs',
    description:
      'Create paid tasks and publish job opportunities for individuals.',
    next:
      'You will be able to set task requirements, deadlines and job details.',
  },
  profile: {
    title: 'Business Profile',
    description:
      'Manage your business identity and public information.',
    next:
      'You will be able to update your business name, description, location and contact details.',
  },
  settings: {
    title: 'Business Settings',
    description:
      'Manage your business account preferences and security.',
    next:
      'Account settings and business permissions will be configured here.',
  },
}

function BusinessDashboardSectionPage() {
  const { section } = useParams()

  const page = sectionInformation[section] || {
    title: 'Business section',
    description: 'This section is part of your business workspace.',
    next: 'More business tools will be added here.',
  }

  return (
    <section className="dashboard-placeholder-page">
      <div className="dashboard-placeholder-page__heading">
        <p className="dashboard-eyebrow">
          BUSINESS WORKSPACE
        </p>

        <h2>{page.title}</h2>
        <p>{page.description}</p>
      </div>

      <div className="dashboard-placeholder">
        <div className="dashboard-placeholder__icon">
          <Construction size={28} />
        </div>

        <span className="dashboard-placeholder__badge">
          In development
        </span>

        <h3>This business feature is not connected yet.</h3>

        <p>{page.next}</p>

        <Link
          to="/dashboard/business"
          className="dashboard-back-link"
        >
          <ArrowLeft size={17} />
          Return to business dashboard
        </Link>
      </div>
    </section>
  )
}

export default BusinessDashboardSectionPage
