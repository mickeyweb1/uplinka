import { Navigate, Route, Routes } from "react-router-dom";

import HomePage from '../pages/public/HomePage.jsx'
import NotFoundPage from '../pages/public/NotFoundPage.jsx'
import BusinessCampaignsPage from '../pages/dashboard/BusinessCampaignsPage.jsx'
import BusinessPromotersPage from "../pages/dashboard/BusinessPromotersPage.jsx";
import CartPage from "../pages/public/CartPage.jsx";
import CheckoutVerifyPage from "../pages/public/CheckoutVerifyPage.jsx";

import {
  AboutPage,
  OpportunitiesPage,
  HowItWorksPage,
  BusinessesPage,
  OrganisationsPage,
} from '../pages/public/InfoPages.jsx'
import IndividualOrdersPage from "../pages/dashboard/IndividualOrdersPage.jsx";
import LoginPage from '../pages/auth/LoginPage.jsx'
import SignupPage from "../pages/auth/SignupPage.jsx";
import AdminLoginPage from "../pages/admin/AdminLoginPage.jsx";
import BusinessOrdersPage from "../pages/dashboard/BusinessOrdersPage.jsx";
import ProtectedAdminRoute from "../components/auth/ProtectedAdminRoute.jsx";
import BusinessProductsPage from '../pages/dashboard/BusinessProductsPage.jsx'
import AdminDashboardPage from '../pages/admin/AdminDashboardPage.jsx'
import MarketplacePage from "../pages/public/MarketplacePage.jsx";
import ProtectedUserRoute from "../components/auth/ProtectedUserRoute.jsx";
import BusinessTasksPage from "../pages/dashboard/BusinessTasksPage.jsx";
import SellerApplicationPage from "../pages/dashboard/SellerApplicationPage.jsx";
import BusinessProfilePage from "../pages/dashboard/BusinessProfilePage.jsx";

import DashboardLayout from '../layouts/DashboardLayout.jsx'
import StorefrontPage from "../pages/public/StorefrontPage.jsx";

import IndividualDashboardPage from '../pages/dashboard/IndividualDashboardPage.jsx'
import DashboardSectionPage from '../pages/dashboard/DashboardSectionPage.jsx'
import DiscoverPage from '../pages/dashboard/DiscoverPage.jsx'
import PromotionsPage from '../pages/dashboard/PromotionsPage.jsx'
import TasksEarningsPage from '../pages/dashboard/TasksEarningsPage.jsx'
import BusinessJobsPage from "../pages/dashboard/BusinessJobsPage.jsx";
import IndividualJobsPage from "../pages/dashboard/IndividualJobsPage.jsx";

import BusinessDashboardPage from '../components/dashboard/BusinessDashboardPage.jsx'
import BusinessDashboardSectionPage from '../components/dashboard/BusinessDashboardSectionPage.jsx'
function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

      

      {/* INDIVIDUAL DASHBOARD */}
      <Route
  path="/dashboard/individual"
  element={
    <ProtectedUserRoute workspaceType="personal">
      <DashboardLayout accountType="individual" />
    </ProtectedUserRoute>
  }
>
        <Route index element={<IndividualDashboardPage />} />
        <Route path="discover" element={<DiscoverPage />} />
        <Route path="promotions" element={<PromotionsPage />} />
        <Route path="tasks-earnings" element={<TasksEarningsPage />} />
        <Route path="orders" element={<IndividualOrdersPage />} />
        <Route path="jobs" element={<IndividualJobsPage />} />
        <Route path=":section" element={<DashboardSectionPage />} />
      </Route>

<Route
  path="/dashboard/business"
  element={
    <ProtectedUserRoute workspaceType="business">
      <DashboardLayout accountType="business" />
    </ProtectedUserRoute>
  }
>
  <Route index element={<BusinessDashboardPage />} />

  <Route path="products" element={<BusinessProductsPage />} />
  <Route path="campaigns" element={<BusinessCampaignsPage />} />
  <Route path="promoters" element={<BusinessPromotersPage />} />
  <Route path="work" element={<BusinessTasksPage />} />
  <Route path="orders" element={<BusinessOrdersPage />} />
  <Route path="jobs" element={<BusinessJobsPage />} />

  <Route
  path="seller-application"
  element={<SellerApplicationPage />}
/>

<Route
  path="profile"
  element={<BusinessProfilePage />}
/>

  <Route
    path=":section"
    element={<BusinessDashboardSectionPage />}
  />
</Route>

      {/* PUBLIC PAGES */}
      <Route path="/about" element={<AboutPage />} />
      <Route path="/opportunities" element={<OpportunitiesPage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/marketplace" element={<MarketplacePage />} />
      <Route path="/businesses" element={<BusinessesPage />} />
      <Route path="/organisations" element={<OrganisationsPage />} />
      <Route path="/cart" element={<CartPage />} />
<Route path="/checkout/verify" element={<CheckoutVerifyPage />} />

      {/* AUTHENTICATION */}
      <Route path="/login" element={<LoginPage />} />

<Route path="/signup" element={<SignupPage />} />

{/* Redirect old signup URLs */}
<Route
  path="/signup/business"
  element={<Navigate to="/signup" replace />}
/>

<Route
  path="/signup/individual"
  element={<Navigate to="/signup" replace />}
/>

{/* ADMIN AUTHENTICATION */}
<Route
  path="/admin/login"
  element={<AdminLoginPage />}
/>

{/* PROTECTED ADMIN DASHBOARD */}
<Route
  path="/admin"
  element={
    <ProtectedAdminRoute>
      <AdminDashboardPage />
    </ProtectedAdminRoute>
  }
/>

{/* OLD FRONTEND PREVIEW */}
<Route
  path="/admin-preview"
  element={<AdminDashboardPage />}
/>

<Route
  path="/store/:storeSlug"
  element={<StorefrontPage />}
/>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default AppRoutes
