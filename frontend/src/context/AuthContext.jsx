import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useLocation } from "react-router-dom";
import { apiRequest } from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [status, setStatus] = useState("checking");

  const location = useLocation();

  // GET ALL USER WORKSPACES
  const refreshWorkspaces = useCallback(async () => {
    const result = await apiRequest("/api/workspaces");

    const workspaceList = Array.isArray(result.workspaces)
      ? result.workspaces
      : [];

    setWorkspaces(workspaceList);

    setUser((currentUser) =>
      currentUser
        ? {
            ...currentUser,
            activeWorkspaceId:
              result.activeWorkspaceId || null,
          }
        : currentUser
    );

    return {
      workspaces: workspaceList,
      activeWorkspaceId: result.activeWorkspaceId || null,
    };
  }, []);

  // REFRESH USER
  const refreshUser = useCallback(async () => {
    try {
      const result = await apiRequest("/api/auth/me");

      setUser(result.user);

      try {
        const workspaceData = await refreshWorkspaces();

        const updatedUser = {
          ...result.user,
          activeWorkspaceId:
            workspaceData.activeWorkspaceId ||
            result.user.activeWorkspaceId ||
            null,
        };

        setUser(updatedUser);

        return updatedUser;
      } catch {
        setWorkspaces([]);
        return result.user;
      }
    } catch {
      setUser(null);
      setWorkspaces([]);
      return null;
    } finally {
      setStatus("ready");
    }
  }, [refreshWorkspaces]);

  // LOAD AUTHENTICATED USER
  useEffect(() => {
    if (location.pathname.startsWith("/admin")) {
      setUser(null);
      setWorkspaces([]);
      setStatus("ready");
      return;
    }

    refreshUser();
  }, [location.pathname, refreshUser]);

  // REGISTER
  const register = useCallback(
    async (details) => {
      const result = await apiRequest("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(details),
      });

      setUser(result.user);

      let workspaceData = {
        workspaces: [],
        activeWorkspaceId: result.user.activeWorkspaceId || null,
      };

      try {
        workspaceData = await refreshWorkspaces();
      } catch {
        setWorkspaces([]);
      }

      const updatedUser = {
        ...result.user,
        activeWorkspaceId:
          workspaceData.activeWorkspaceId ||
          result.user.activeWorkspaceId ||
          null,
      };

      const activeWorkspace = workspaceData.workspaces.find(
        (workspace) =>
          workspace.id === updatedUser.activeWorkspaceId
      ) || null;

      setUser(updatedUser);
      setStatus("ready");

      return {
        ...updatedUser,
        activeWorkspace,
        workspaces: workspaceData.workspaces,
      };
    },
    [refreshWorkspaces]
  );

  // LOGIN
  const login = useCallback(
    async (details) => {
      const result = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(details),
      });

      setUser(result.user);

      let workspaceData = {
        workspaces: [],
        activeWorkspaceId: result.user.activeWorkspaceId || null,
      };

      try {
        workspaceData = await refreshWorkspaces();
      } catch {
        setWorkspaces([]);
      }

      const updatedUser = {
        ...result.user,
        activeWorkspaceId:
          workspaceData.activeWorkspaceId ||
          result.user.activeWorkspaceId ||
          null,
      };

      const activeWorkspace = workspaceData.workspaces.find(
        (workspace) =>
          workspace.id === updatedUser.activeWorkspaceId
      ) || null;

      setUser(updatedUser);
      setStatus("ready");

      return {
        ...updatedUser,
        activeWorkspace,
        workspaces: workspaceData.workspaces,
      };
    },
    [refreshWorkspaces]
  );

  // CREATE BUSINESS WORKSPACE
  const createBusinessWorkspace = useCallback(
    async (details) => {
      const result = await apiRequest("/api/workspaces", {
        method: "POST",
        body: JSON.stringify(details),
      });

      await refreshWorkspaces();

      return result.workspace;
    },
    [refreshWorkspaces]
  );

  // SWITCH WORKSPACE
  const switchWorkspace = useCallback(
    async (workspaceId) => {
      const result = await apiRequest(
        `/api/workspaces/${workspaceId}/switch`,
        {
          method: "POST",
        }
      );

      await refreshWorkspaces();

      return result.workspace;
    },
    [refreshWorkspaces]
  );

  // LOGOUT
  const logout = useCallback(async () => {
    await apiRequest("/api/auth/logout", {
      method: "POST",
    });

    setUser(null);
    setWorkspaces([]);
    setStatus("ready");
  }, []);

  const activeWorkspace =
    workspaces.find(
      (workspace) => workspace.id === user?.activeWorkspaceId
    ) || null;

  const value = useMemo(
    () => ({
      user,
      status,
      workspaces,
      activeWorkspace,

      register,
      login,
      logout,

      refreshUser,
      refreshWorkspaces,

      createBusinessWorkspace,
      switchWorkspace,
    }),
    [
      user,
      status,
      workspaces,
      activeWorkspace,
      register,
      login,
      logout,
      refreshUser,
      refreshWorkspaces,
      createBusinessWorkspace,
      switchWorkspace,
    ]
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
