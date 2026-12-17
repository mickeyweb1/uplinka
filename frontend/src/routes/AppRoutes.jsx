
import { Route, Routes } from 'react-router-dom'

import HomePage from '../pages/public/HomePage.jsx'
import NotFoundPage from '../pages/public/NotFoundPage.jsx'

import {
  AboutPage,
  OpportunitiesPage,
  HowItWorksPage,
  BusinessesPage,
  OrganisationsPage,
} from '../pages/public/InfoPages.jsx'

import LoginPage from '../pages/auth/LoginPage.jsx'
import SignupChoicePage from '../pages/auth/SignupChoicePage.jsx'
import BusinessSignupPage from '../pages/auth/BusinessSignupPage.jsx'
import IndividualSignupPage from '../pages/auth/IndividualSignupPage.jsx'

import DashboardLayout from '../layouts/DashboardLayout.jsx'
import IndividualDashboardPage from '../pages/dashboard/IndividualDashboardPage.jsx'
import DashboardSectionPage from '../pages/dashboard/DashboardSectionPage.jsx'
import DiscoverPage from '../pages/dashboard/DiscoverPage.jsx'
import PromotionsPage from '../pages/dashboard/PromotionsPage.jsx'
import TasksEarningsPage from '../pages/dashboard/TasksEarningsPage.jsx'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

      <Route
        path="/dashboard/individual"
        element={<DashboardLayout accountType="individual" />}
      >
        <Route index element={<IndividualDashboardPage />} />

        <Route path="discover" element={<DiscoverPage />} />
        <Route path="promotions" element={<PromotionsPage />} />
        <Route path="tasks-earnings" element={<TasksEarningsPage />} />

        <Route path=":section" element={<DashboardSectionPage />} />
      </Route>

      <Route path="/about" element={<AboutPage />} />
      <Route path="/opportunities" element={<OpportunitiesPage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/businesses" element={<BusinessesPage />} />
      <Route path="/organisations" element={<OrganisationsPage />} />

      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupChoicePage />} />
      <Route path="/signup/business" element={<BusinessSignupPage />} />
      <Route path="/signup/individual" element={<IndividualSignupPage />} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default AppRoutes
