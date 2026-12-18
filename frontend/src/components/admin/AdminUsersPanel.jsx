import { useEffect, useState } from "react";
import { Search, Users, AlertCircle } from "lucide-react";

import { apiRequest } from "../../services/api.js";

function AdminUsersPanel({ search }) {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "10",
          search: search || "",
        });

        const result = await apiRequest(
          `/api/admin/dashboard/users?${params.toString()}`
        );

        if (!cancelled) {
          setUsers(result.users);
          setPagination(result.pagination);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load users.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [page, search]);

  function formatDate(date) {
    if (!date) return "Not available";

    return new Intl.DateTimeFormat("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(date));
  }

  return (
    <section className="admin-content-section">

      <div className="admin-section-heading">
        <div>
          <h2>Platform users</h2>
          <p>
            View registered Individual and Business accounts.
            These records come directly from MongoDB.
          </p>
        </div>

        <span className="admin-section-count">
          {pagination.total} registered accounts
        </span>
      </div>

      {error && (
        <div className="admin-users-error" role="alert">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {loading ? (
        <div className="admin-users-loading">
          <div className="admin-route-spinner" />
          <p>Loading platform users...</p>
        </div>
      ) : users.length === 0 ? (
        <div className="admin-empty-state">
          <Users size={30} />

          <h3>No users found</h3>

          <p>
            {search
              ? "No accounts match your search."
              : "There are currently no registered platform users in this database."}
          </p>
        </div>
      ) : (
        <>
          <div className="admin-users-table-wrapper">
            <table className="admin-users-table">
              <thead>
                <tr>
                  <th>USER</th>
                  <th>ACCOUNT TYPE</th>
                  <th>ROLE</th>
                  <th>STATUS</th>
                  <th>JOINED</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => (
                  <tr key={user._id}>
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-user-cell__avatar">
                          {(user.name || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div>
                          <strong>{user.name}</strong>
                          <span>{user.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="admin-type-badge">
                        {user.accountType}
                      </span>
                    </td>

                    <td>
                      {user.role === "instructor"
                        ? "Instructor"
                        : "User"}
                    </td>

                    <td>
                      <span
                        className={`admin-status ${
                          user.isActive
                            ? "admin-status--approved"
                            : "admin-status--rejected"
                        }`}
                      >
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>{formatDate(user.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="admin-users-pagination">
            <span>
              Showing {users.length} of {pagination.total} accounts
            </span>

            <div>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </button>

              <span>
                Page {pagination.page} of {Math.max(1, pagination.pages)}
              </span>

              <button
                type="button"
                disabled={page >= pagination.pages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export default AdminUsersPanel;