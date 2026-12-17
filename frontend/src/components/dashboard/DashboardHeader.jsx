
import { Link } from 'react-router-dom'
import { Menu, ArrowUpRight } from 'lucide-react'

function DashboardHeader({
  onMenuClick,
  accountType = 'individual',
}) {
  const isBusiness = accountType === 'business'

  return (
    <header className="dashboard-header">
      <div className="dashboard-header__left">
        <button
          type="button"
          className="dashboard-header__menu"
          onClick={onMenuClick}
          aria-label="Open dashboard menu"
        >
          <Menu size={22} />
        </button>

        <div>
          <p className="dashboard-header__eyebrow">
            {isBusiness ? 'BUSINESS WORKSPACE' : 'INDIVIDUAL WORKSPACE'}
          </p>

          <h1>
            {isBusiness ? 'Business dashboard' : 'Dashboard'}
          </h1>
        </div>
      </div>

      <Link to="/" className="dashboard-website-link">
        <span>Visit website</span>
        <ArrowUpRight size={17} />
      </Link>
    </header>
  )
}

export default DashboardHeader
