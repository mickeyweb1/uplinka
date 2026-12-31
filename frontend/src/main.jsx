import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import './styles/components.css'
import './styles/layouts.css'
import './styles/dashboard.css'
import './styles/business-products-polish.css'
import './styles/pages.css'
import './styles/polish.css'
import './styles/admin-auth.css'
import "./styles/storefront.css";
import "./styles/business-tasks.css";
import "./styles/auth-feedback.css";
import "./styles/marketplace.css";
import App from './App.jsx'
import "./styles/media.css";

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
