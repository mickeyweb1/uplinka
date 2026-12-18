import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { apiRequest } from "../services/api.js";
import { useLocation } from "react-router-dom";

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const location = useLocation();
  const [admin, setAdmin] = useState(null);
  const [status, setStatus] = useState("checking");

  // Verify the current admin session.
  const refreshAdmin = useCallback(async () => {
    try {
      const result = await apiRequest("/api/admin/auth/me");

      setAdmin(result.admin);
      return result.admin;
    } catch {
      setAdmin(null);
      return null;
    } finally {
      setStatus("ready");
    }
  }, []);

  // Check for an existing session when the application loads.
useEffect(() => {
  const isProtectedAdminPage =
    location.pathname === "/admin" ||
    (
      location.pathname.startsWith("/admin/") &&
      location.pathname !== "/admin/login"
    );

  if (isProtectedAdminPage) {
    refreshAdmin();
  } else {
    setAdmin(null);
    setStatus("ready");
  }
}, [location.pathname, refreshAdmin]);

  // Admin login.
  const login = async ({ email, password }) => {
    const result = await apiRequest("/api/admin/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    setAdmin(result.admin);
    setStatus("ready");

    return result.admin;
  };

  // Admin logout.
const logout = async () => {
  await apiRequest("/api/admin/auth/logout", {
    method: "POST",
  });

  setAdmin(null);
  setStatus("ready");
};

  const value = useMemo(
    () => ({
      admin,
      status,
      login,
      logout,
      refreshAdmin,
    }),
    [admin, status, refreshAdmin]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);

  if (!context) {
    throw new Error(
      "useAdminAuth must be used inside AdminAuthProvider"
    );
  }

  return context;
}