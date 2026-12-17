
import { useState } from 'react'
import { Outlet } from 'react-router-dom'

import DashboardSidebar from '../components/dashboard/DashboardSidebar.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import DashboardMobileNav from '../components/dashboard/DashboardMobileNav.jsx'

function DashboardLayout({ accountType = 'individual' }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  function closeSidebar() {
    setSidebarOpen(false)
  }

  function toggleSidebar() {
    setSidebarOpen((open) => !open)
  }

  return (
    <div className="dashboard-shell">
      <DashboardSidebar
        accountType={accountType}
        isOpen={sidebarOpen}
        onNavigate={closeSidebar}
      />

      {sidebarOpen && (
        <button
          type="button"
          className="dashboard-backdrop"
          onClick={closeSidebar}
          aria-label="Close dashboard menu"
        />
      )}

      <div className="dashboard-main">
        <DashboardHeader
          onMenuClick={toggleSidebar}
          accountType={accountType}
        />

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>

      <DashboardMobileNav accountType={accountType} />
    </div>
  )
}

export default DashboardLayout
