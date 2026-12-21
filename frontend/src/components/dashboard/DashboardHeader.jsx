import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, ArrowUpRight, LogOut } from "lucide-react";
import WorkspaceSwitcher from "./WorkspaceSwitcher.jsx";

import { useAuth } from "../../context/AuthContext.jsx";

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
      setError(err.message || "Unable to log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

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
            {isBusiness
              ? "BUSINESS WORKSPACE"
              : "INDIVIDUAL WORKSPACE"}
          </p>

          <h1>
            {isBusiness ? "Business dashboard" : "Dashboard"}
          </h1>
        </div>
      </div>

      <div className="dashboard-header__actions">

  <div className="dashboard-header__actions">

  <WorkspaceSwitcher />

  <Link to="/" className="dashboard-website-link">
    <span>Visit website</span>
    <ArrowUpRight size={17} />
  </Link>

  <button
    type="button"
    className="dashboard-logout-button"
    onClick={handleLogout}
    disabled={loggingOut}
  >
    <LogOut size={16} />

    {loggingOut ? "Signing out..." : "Logout"}
  </button>

</div>

        <Link to="/" className="dashboard-website-link">
          <span>Visit website</span>
          <ArrowUpRight size={17} />
        </Link>

        <button
          type="button"
          className="dashboard-logout-button"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          <LogOut size={16} />

          {loggingOut ? "Signing out..." : "Logout"}
        </button>
      </div>

      {error && (
        <p className="dashboard-header__error" role="alert">
          {error}
        </p>
      )}
    </header>
  );
}

export default DashboardHeader;
