
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { Bell, CheckCheck, X } from "lucide-react";

import { apiRequest } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.DEV
    ? "http://localhost:5000"
    : "https://uplinkay.onrender.com");

const IDLE_DISCONNECT_MS = 5 * 60 * 1000;

function formatDate(value) {
  if (!value) return "";

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function DashboardNotificationCenter() {
  const { activeWorkspace } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  const knownIdsRef = useRef(new Set());

  useEffect(() => {
    if (!activeWorkspace?.id) return;

    let disposed = false;
    let idleTimer = null;
    let lastActivityAt = 0;

    knownIdsRef.current = new Set();

    async function loadNotifications() {
      try {
        const result = await apiRequest("/api/notifications");

        if (disposed || !result.success) return;

        const list = Array.isArray(result.notifications)
          ? result.notifications
          : [];

        knownIdsRef.current = new Set(
          list.map((item) => item.id)
        );

        setNotifications(list);
        setUnreadCount(Number(result.unreadCount) || 0);
        setError("");
      } catch (err) {
        if (!disposed) {
          setError(
            err.message || "Unable to load notifications."
          );
        }
      }
    }

    const socket = io(SOCKET_URL, {
      autoConnect: false,
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,

      // A fresh short-lived ticket is requested on every connection,
      // including automatic reconnections.
      auth: (callback) => {
        apiRequest("/api/notifications/socket-ticket", {
          method: "POST",
        })
          .then((result) => {
            if (!result.ticket) {
              throw new Error("Socket ticket was not returned.");
            }

            callback({ ticket: result.ticket });
          })
          .catch((err) => {
            if (!disposed) {
              setError(
                err.message || "Unable to authenticate live updates."
              );
            }

            callback({});
          });
      },
    });

    socket.on("connect", () => {
      if (disposed) return;

      setError("");
      loadNotifications();
    });

    socket.on("notification:new", (notification) => {
      if (
        disposed ||
        !notification?.id ||
        knownIdsRef.current.has(notification.id)
      ) {
        return;
      }

      knownIdsRef.current.add(notification.id);

      setNotifications((current) =>
        [notification, ...current].slice(0, 40)
      );

      if (!notification.readAt) {
        setUnreadCount((current) => current + 1);
      }
    });

    socket.on("connect_error", () => {
      if (!disposed) {
        setError("Reconnecting to live notifications...");
      }
    });

    function clearIdleTimer() {
      if (idleTimer) {
        window.clearTimeout(idleTimer);
        idleTimer = null;
      }
    }

    function scheduleIdleDisconnect() {
      clearIdleTimer();

      idleTimer = window.setTimeout(() => {
        socket.disconnect();
      }, IDLE_DISCONNECT_MS);
    }

    function handleUserActivity() {
      if (document.visibilityState !== "visible") return;

      // Ignore excessively frequent pointer events.
      const now = Date.now();

      if (now - lastActivityAt < 1000) return;

      lastActivityAt = now;

      if (!socket.connected && !socket.active) {
        socket.connect();
      }

      scheduleIdleDisconnect();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        clearIdleTimer();
        socket.disconnect();
        return;
      }

      lastActivityAt = 0;
      handleUserActivity();
    }

    const activityEvents = [
      "pointerdown",
      "pointermove",
      "keydown",
      "touchstart",
      "wheel",
    ];

    activityEvents.forEach((eventName) => {
      window.addEventListener(
        eventName,
        handleUserActivity,
        { passive: true }
      );
    });

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    // Connect when the dashboard first becomes active.
    handleUserActivity();

    return () => {
      disposed = true;

      clearIdleTimer();

      activityEvents.forEach((eventName) => {
        window.removeEventListener(
          eventName,
          handleUserActivity
        );
      });

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [activeWorkspace?.id]);

  async function openNotification(notification) {
    if (!notification.readAt) {
      try {
        await apiRequest(
          `/api/notifications/${notification.id}/read`,
          { method: "PATCH" }
        );

        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id
              ? { ...item, readAt: new Date().toISOString() }
              : item
          )
        );

        setUnreadCount((current) => Math.max(0, current - 1));
      } catch (err) {
        setError(
          err.message || "Unable to mark notification as read."
        );
      }
    }

    setIsOpen(false);

    const destination =
      notification.type === "order_paid"
        ? "/dashboard/business/orders"
        : activeWorkspace?.type === "business"
          ? "/dashboard/business/orders"
          : "/dashboard/individual/orders";

    navigate(destination);
  }

  async function markAllAsRead() {
    if (unreadCount === 0 || markingAll) return;

    try {
      setMarkingAll(true);

      await apiRequest("/api/notifications/read-all", {
        method: "PATCH",
      });

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          readAt: item.readAt || new Date().toISOString(),
        }))
      );

      setUnreadCount(0);
      setError("");
    } catch (err) {
      setError(
        err.message || "Unable to update notifications."
      );
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="dashboard-notifications">
      <button
        type="button"
        className="dashboard-notifications__trigger"
        onClick={() => setIsOpen((current) => !current)}
        aria-label={`Notifications${
          unreadCount ? `, ${unreadCount} unread` : ""
        }`}
        aria-expanded={isOpen}
      >
        <Bell size={19} />

        {unreadCount > 0 && (
          <span className="dashboard-notifications__count">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="dashboard-notifications__panel">
          <div className="dashboard-notifications__heading">
            <div>
              <strong>Notifications</strong>
              <span>{unreadCount} unread</span>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close notifications"
            >
              <X size={17} />
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              className="dashboard-notifications__mark-all"
              onClick={markAllAsRead}
              disabled={markingAll}
            >
              <CheckCheck size={15} />
              {markingAll ? "Updating..." : "Mark all as read"}
            </button>
          )}

          {error && (
            <p className="dashboard-notifications__error">
              {error}
            </p>
          )}

          <div className="dashboard-notifications__list">
            {notifications.length === 0 ? (
              <div className="dashboard-notifications__empty">
                <Bell size={25} />
                <strong>You're all caught up.</strong>
                <span>New order updates will appear here.</span>
              </div>
            ) : (
              notifications.map((notification) => (
                <button
                  type="button"
                  key={notification.id}
                  className={`dashboard-notifications__item ${
                    notification.readAt ? "" : "is-unread"
                  }`}
                  onClick={() => openNotification(notification)}
                >
                  <span className="dashboard-notifications__item-dot" />

                  <span className="dashboard-notifications__item-content">
                    <strong>{notification.title}</strong>
                    <span>{notification.message}</span>
                    <small>{formatDate(notification.createdAt)}</small>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardNotificationCenter;
