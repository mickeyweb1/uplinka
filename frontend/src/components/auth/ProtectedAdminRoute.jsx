import { Navigate, useLocation } from "react-router-dom";
import { useAdminAuth } from "../../context/AdminAuthContext.jsx";

function ProtectedAdminRoute({ children }) {
  const { admin, status } = useAdminAuth();
  const location = useLocation();

  if (status === "checking") {
    return (
      <div className="admin-route-loading">
        <div className="admin-route-spinner"></div>
        <p>Verifying administrator access...</p>
      </div>
    );
  }

  if (!admin || admin.role !== "admin") {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return children;
}

export default ProtectedAdminRoute;