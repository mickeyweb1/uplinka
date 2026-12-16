import { Route, Routes } from 'react-router-dom'
import HomePage from '../pages/public/HomePage.jsx'
import LoginPage from '../pages/auth/LoginPage.jsx'
import SignupChoicePage from '../pages/auth/SignupChoicePage.jsx'
import BusinessSignupPage from '../pages/auth/BusinessSignupPage.jsx'
import IndividualSignupPage from '../pages/auth/IndividualSignupPage.jsx'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupChoicePage />} />
      <Route path="/signup/business" element={<BusinessSignupPage />} />
      <Route path="/signup/individual" element={<IndividualSignupPage />} />
    </Routes>
  )
}

export default AppRoutes
