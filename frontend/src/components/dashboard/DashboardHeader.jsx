import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Menu,
  ArrowUpRight,
  LogOut,
} from "lucide-react";

import WorkspaceSwitcher from "./WorkspaceSwitcher.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import DashboardNotificationCenter from "./DashboardNotificationCenter.jsx";

function DashboardHeader({
  onMenuClick,
  accountType = "individual",
}) {
  const isBusiness = accountType === "business";

  const { logout } = useAuth();
  const navigate = useNavigate();

  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    setError("");
    setLoggingOut(true);

    try {
      await logout();

      navigate("/login", {
        replace: true,
      });
    } catch (err) {
      setError(
        err.message || "Unable to log out. Please try again."
      );
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="dashboard-header">

      {/* LEFT */}
      <div className="dashboard-header__left">

        <button
          type="button"
          className="dashboard-header__menu"
          onClick={onMenuClick}
          aria-label="Open dashboard menu"
        >
          <Menu size={21} />
        </button>

        <div className="dashboard-header__title">
          <p className="dashboard-header__eyebrow">
  <span>
    {isBusiness ? "BUSINESS" : "PERSONAL"}
  </span>

  <span>WORKSPACE</span>
</p>

          <h1>
            {isBusiness
              ? "Business dashboard"
              : "Dashboard"}
          </h1>
        </div>

      </div>

      {/* RIGHT */}
<div className="dashboard-header__actions">

  <DashboardNotificationCenter />

  <WorkspaceSwitcher />

        <Link
          to="/"
          className="dashboard-website-link"
        >
          <span>Visit website</span>
          <ArrowUpRight size={16} />
        </Link>

        <button
          type="button"
          className="dashboard-logout-button"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          <LogOut size={16} />

          <span>
            {loggingOut ? "Signing out..." : "Logout"}
          </span>
        </button>

      </div>

      {error && (
        <p
          className="dashboard-header__error"
          role="alert"
        >
          {error}
        </p>
      )}

    </header>
  );
}

export default DashboardHeader;
