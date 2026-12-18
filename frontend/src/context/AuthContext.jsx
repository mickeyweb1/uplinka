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

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const location = useLocation();
  const [status, setStatus] = useState("checking");

  const refreshUser = useCallback(async () => {
    try {
      const result = await apiRequest("/api/auth/me");

      setUser(result.user);
      return result.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setStatus("ready");
    }
  }, []);

useEffect(() => {
  // Admin pages must not check normal user authentication.
  if (location.pathname.startsWith("/admin")) {
    setUser(null);
    setStatus("ready");
    return;
  }

  refreshUser();
}, [location.pathname, refreshUser]);

  const register = async (details) => {
    const result = await apiRequest("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(details),
    });

    setUser(result.user);
    setStatus("ready");

    return result.user;
  };

  const login = async (details) => {
    const result = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(details),
    });

    setUser(result.user);
    setStatus("ready");

    return result.user;
  };

const logout = async () => {
  await apiRequest("/api/auth/logout", {
    method: "POST",
  });

  setUser(null);
  setStatus("ready");
};

  const value = useMemo(
    () => ({
      user,
      status,
      register,
      login,
      logout,
      refreshUser,
    }),
    [user, status, refreshUser]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}