
import { Link, NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Compass,
  Megaphone,
  WalletCards,
  Briefcase,
  BookOpen,
  User,
  Settings,
  ArrowLeft,
} from 'lucide-react'

import Brand from '../common/Brand.jsx'

const individualLinks = [
  { label: 'Overview', path: '', icon: LayoutDashboard },
  { label: 'Discover', path: 'discover', icon: Compass },
  { label: 'My Promotions', path: 'promotions', icon: Megaphone },
  { label: 'Tasks & Earnings', path: 'tasks-earnings', icon: WalletCards },
  { label: 'Jobs', path: 'jobs', icon: Briefcase },
  { label: 'Learn Skills', path: 'learn-skills', icon: BookOpen },
  { label: 'My Profile', path: 'profile', icon: User },
  { label: 'Settings', path: 'settings', icon: Settings },
]

function DashboardSidebar({
  accountType = 'individual',
  isOpen,
  onNavigate,
}) {
  const basePath = `/dashboard/${accountType}`

  const links = individualLinks

  return (
    <aside
      className={`dashboard-sidebar${isOpen ? ' dashboard-sidebar--open' : ''}`}
    >
      <div className="dashboard-sidebar__brand">
        <Brand />
      </div>

      <div className="dashboard-sidebar__label">
        WORKSPACE MENU
      </div>

      <nav className="dashboard-sidebar__nav">
        {links.map((item) => {
          const Icon = item.icon

          const destination = item.path
            ? `${basePath}/${item.path}`
            : basePath

          return (
            <NavLink
              key={item.label}
              to={destination}
              end={item.path === ''}
              onClick={onNavigate}
              className={({ isActive }) =>
                `dashboard-nav-link${isActive ? ' dashboard-nav-link--active' : ''}`
              }
            >
              <Icon size={19} strokeWidth={1.9} />
              <span>{item.label}</span>

              {item.path === 'learn-skills' && (
                <span className="dashboard-nav-link__soon">
                  Soon
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="dashboard-sidebar__bottom">
        <div className="dashboard-account-card">
          <div className="dashboard-account-card__avatar">
            I
          </div>

          <div>
            <strong>Individual account</strong>
            <span>Personal workspace</span>
          </div>
        </div>

        <Link
          to="/"
          className="dashboard-back-link"
          onClick={onNavigate}
        >
          <ArrowLeft size={18} />
          <span>Back to website</span>
        </Link>
      </div>
    </aside>
  )
}

export default DashboardSidebar
