import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, X } from "lucide-react";

import { apiRequest } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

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

  useEffect(() => {
    let mounted = true;

    async function loadNotifications() {
      if (!activeWorkspace) return;

      try {
        const result = await apiRequest("/api/notifications");

        if (!mounted) return;

        if (result.success) {
          setNotifications(
            Array.isArray(result.notifications)
              ? result.notifications
              : []
          );

          setUnreadCount(Number(result.unreadCount) || 0);
          setError("");
        }
      } catch (err) {
        if (mounted) {
          setError(err.message || "Notifications unavailable.");
        }
      }
    }

    loadNotifications();

    const timer = setInterval(loadNotifications, 30000);

    return () => {
      mounted = false;
      clearInterval(timer);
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
        setError(err.message || "Unable to mark notification as read.");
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
      setError(err.message || "Unable to update notifications.");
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
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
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
              <span>
                {unreadCount} unread
              </span>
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
