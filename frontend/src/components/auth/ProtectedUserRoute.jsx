import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";

function ProtectedUserRoute({ children, workspaceType }) {
  const { user, status, activeWorkspace } = useAuth();
  const location = useLocation();

  if (status === "checking") {
    return (
      <div className="admin-route-loading">
        <div className="admin-route-spinner" />
        <p>Checking your account...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  const currentWorkspaceType =
    activeWorkspace?.type ||
    (user.accountType === "business" ? "business" : "personal");

  const correctDashboard =
    currentWorkspaceType === "business"
      ? "/dashboard/business"
      : "/dashboard/individual";

  const requestedWorkspaceType =
    workspaceType === "business" ? "business" : "personal";

  if (currentWorkspaceType !== requestedWorkspaceType) {
    return (
      <Navigate
        to={correctDashboard}
        replace
      />
    );
  }

  return children;
}

export default ProtectedUserRoute;
