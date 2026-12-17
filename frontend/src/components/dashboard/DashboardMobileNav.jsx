
import { NavLink } from 'react-router-dom'
import {
  House,
  Compass,
  Megaphone,
  WalletCards,
  User,
} from 'lucide-react'

const navigationItems = [
  {
    label: 'Home',
    path: '/dashboard/individual',
    icon: House,
    end: true,
  },
  {
    label: 'Discover',
    path: '/dashboard/individual/discover',
    icon: Compass,
  },
  {
    label: 'Promote',
    path: '/dashboard/individual/promotions',
    icon: Megaphone,
  },
  {
    label: 'Tasks',
    path: '/dashboard/individual/tasks-earnings',
    icon: WalletCards,
  },
  {
    label: 'Profile',
    path: '/dashboard/individual/profile',
    icon: User,
  },
]

function DashboardMobileNav() {
  return (
    <nav
      className="dashboard-mobile-nav"
      aria-label="Mobile dashboard navigation"
    >
      {navigationItems.map((item) => {
        const Icon = item.icon

        return (
          <NavLink
            key={item.label}
            to={item.path}
            end={item.end}
            className={({ isActive }) =>
              `dashboard-mobile-nav__link${
                isActive ? ' dashboard-mobile-nav__link--active' : ''
              }`
            }
          >
            <Icon size={21} strokeWidth={1.9} />
            <span>{item.label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}

export default DashboardMobileNav
