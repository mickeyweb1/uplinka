import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";

function ProtectedUserRoute({ children, accountType }) {
  const { user, status } = useAuth();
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

  if (user.accountType !== accountType) {
    return (
      <Navigate
        to={`/dashboard/${user.accountType}`}
        replace
      />
    );
  }

  return children;
}

export default ProtectedUserRoute;