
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
  Building2,
  Package,
  Users,
  BarChart3,
  ClipboardList,
  BadgeCheck,
  ShoppingBag,
} from 'lucide-react'

import Brand from '../common/Brand.jsx'

const individualLinks = [
  { label: 'Overview', path: '', icon: LayoutDashboard },
  { label: 'Discover', path: 'discover', icon: Compass },
  { label: 'My Promotions', path: 'promotions', icon: Megaphone },
  { label: 'Tasks & Earnings', path: 'tasks-earnings', icon: WalletCards },
  { label: "My Orders", path: "orders", icon: ShoppingBag },
  { label: 'Jobs', path: 'jobs', icon: Briefcase },
  { label: 'Learn Skills', path: 'learn-skills', icon: BookOpen },
  { label: 'My Profile', path: 'profile', icon: User },
  { label: "Marketplace", path: "/marketplace", icon: ShoppingBag },
  { label: 'Settings', path: 'settings', icon: Settings },
]

const businessLinks = [
  { label: 'Overview', path: '', icon: LayoutDashboard },
  { label: 'Products & Services', path: 'products', icon: Package },
  { label: 'Campaigns', path: 'campaigns', icon: Megaphone },
  { label: 'Promoters', path: 'promoters', icon: Users },
  { label: 'Sales & Referrals', path: 'sales', icon: BarChart3 },
  { label: "Jobs", path: "jobs", icon: Briefcase },
{ label: 'Paid Tasks', path: 'work', icon: ClipboardList },
  { label: "Orders", path: "orders", icon: ShoppingBag },
  { label: 'Business Profile', path: 'profile', icon: Building2 },
  { label: 'Settings', path: 'settings', icon: Settings },
  {
  label: "Seller Verification",
  path: "seller-application",
  icon: BadgeCheck,
},
]

function DashboardSidebar({
  accountType = 'individual',
  isOpen,
  onNavigate,
}) {
  const basePath = `/dashboard/${accountType}`
  const isBusiness = accountType === 'business'

  const links = isBusiness ? businessLinks : individualLinks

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

          const destination = item.path.startsWith("/")
  ? item.path
  : item.path
    ? `${basePath}/${item.path}`
    : basePath;

          return (
            <NavLink
              key={item.label}
              to={destination}
              end={item.path === "" || item.path === "/marketplace"}
              onClick={onNavigate}
              className={({ isActive }) =>
                `dashboard-nav-link${
                  isActive ? ' dashboard-nav-link--active' : ''
                }`
              }
            >
              <Icon size={19} strokeWidth={1.9} />
              <span>{item.label}</span>

              {!isBusiness && item.path === 'learn-skills' && (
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
            {isBusiness ? 'B' : 'I'}
          </div>

          <div>
            <strong>
              {isBusiness ? 'Business account' : 'Individual account'}
            </strong>
            <span>
              {isBusiness ? 'Business workspace' : 'Personal workspace'}
            </span>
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
