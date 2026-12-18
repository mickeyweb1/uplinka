import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Store,
  XCircle,
  ExternalLink,
} from "lucide-react";

import { apiRequest } from "../../services/api.js";

function AdminSellerApplicationsPanel({ search }) {
  const [applications, setApplications] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("pending");

  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "10",
          status,
          search: search || "",
        });

        const result = await apiRequest(
          `/api/admin/seller-applications?${params.toString()}`
        );

        if (!cancelled) {
          setApplications(result.applications);
          setPagination(result.pagination);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load seller applications.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [page, status, search]);

  function formatDate(date) {
    if (!date) return "Not available";

    return new Intl.DateTimeFormat("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(date));
  }

  async function reviewApplication(applicationId, newStatus) {
    const reviewNote = notes[applicationId] || "";

    if (newStatus === "rejected" && reviewNote.trim().length < 10) {
      setError("Provide a clear rejection reason of at least 10 characters.");
      return;
    }

    setError("");
    setNotice("");
    setProcessingId(applicationId);

    try {
      const result = await apiRequest(
        `/api/admin/seller-applications/${applicationId}/review`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status: newStatus,
            reviewNote: reviewNote.trim(),
          }),
        }
      );

      setApplications((current) =>
        current.map((application) =>
          application._id === applicationId
            ? result.application
            : application
        )
      );

      setNotice(result.message);
      window.dispatchEvent(
        new Event("uplinka:seller-applications-updated")
      );
    } catch (err) {
      setError(err.message || "Unable to review this application.");
    } finally {
      setProcessingId("");
    }
  }

  return (
    <section className="admin-content-section">
      <div className="admin-section-heading">
        <div>
          <h2>Seller applications</h2>
          <p>
            Review businesses requesting permission to sell on Uplinka.
            These records are loaded from MongoDB.
          </p>
        </div>

        <span className="admin-section-count">
          {pagination.total} applications
        </span>
      </div>

      <div className="admin-seller-toolbar">
        <label>
          <span>Application status</span>

          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="pending">Pending review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>
      </div>

      {error && (
        <div className="admin-users-error" role="alert">
          {error}
        </div>
      )}

      {notice && (
        <div className="admin-seller-notice" role="status">
          <CheckCircle2 size={17} />
          {notice}
        </div>
      )}

      {loading ? (
        <div className="admin-users-loading">
          <div className="admin-route-spinner" />
          <p>Loading seller applications...</p>
        </div>
      ) : applications.length === 0 ? (
        <div className="admin-empty-state">
          <Store size={30} />

          <h3>No applications found</h3>

          <p>
            There are currently no applications in this category
            matching your search.
          </p>
        </div>
      ) : (
        <>
          <div className="admin-seller-list">
            {applications.map((application) => {
              const applicantName =
                application.user?.name || "Unknown business owner";

              const applicantEmail =
                application.user?.email || "Email unavailable";

              const isProcessing =
                processingId === application._id;

              return (
                <article
                  className="admin-seller-card"
                  key={application._id}
                >
                  <div className="admin-seller-card__header">
                    <div>
                      <span className="admin-record-id">
                        APPLICATION {application._id.slice(-8).toUpperCase()}
                      </span>

                      <h3>{application.businessName}</h3>

                      <p>
                        Submitted by {applicantName} · {applicantEmail}
                      </p>
                    </div>

                    <span
                      className={`admin-status admin-status--${application.status}`}
                    >
                      {application.status}
                    </span>
                  </div>

                  <div className="admin-seller-card__details">
                    <p>
                      <strong>Business type:</strong>{" "}
                      {application.businessType}
                    </p>

                    <p>
                      <strong>Industry:</strong>{" "}
                      {application.industry}
                    </p>

                    <p>
                      <strong>Location:</strong>{" "}
                      {application.city}, {application.state}
                    </p>

                    <p>
                      <strong>Phone:</strong>{" "}
                      {application.phone}
                    </p>

                    <p>
                      <strong>Registration number:</strong>{" "}
                      {application.registrationNumber || "Not provided"}
                    </p>

                    <p>
                      <strong>Submitted:</strong>{" "}
                      {formatDate(application.submittedAt)}
                    </p>

                    <div>
                      <strong>Business description:</strong>
                      <p className="admin-seller-description">
                        {application.description}
                      </p>
                    </div>

                    {application.website && (
                      <a
                        href={application.website}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Business website
                        <ExternalLink size={13} />
                      </a>
                    )}

                    {application.socialLink && (
                      <a
                        href={application.socialLink}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Social media
                        <ExternalLink size={13} />
                      </a>
                    )}
                  </div>

                  {application.reviewNote && (
                    <div className="admin-seller-review-note">
                      <strong>Previous review note</strong>
                      <p>{application.reviewNote}</p>
                    </div>
                  )}

                  {application.status === "pending" && (
                    <div className="admin-seller-review">
                      <label>
                        Review note

                        <textarea
                          value={notes[application._id] || ""}
                          onChange={(event) =>
                            setNotes((current) => ({
                              ...current,
                              [application._id]: event.target.value,
                            }))
                          }
                          rows={3}
                          maxLength={1000}
                          placeholder="Explain your decision. A clear reason is required when rejecting an application."
                        />
                      </label>

                      <div className="admin-seller-actions">
                        <button
                          type="button"
                          className="admin-action-button admin-action-button--success"
                          disabled={isProcessing}
                          onClick={() =>
                            reviewApplication(application._id, "approved")
                          }
                        >
                          <CheckCircle2 size={15} />
                          Approve
                        </button>

                        <button
                          type="button"
                          className="admin-action-button admin-action-button--danger"
                          disabled={isProcessing}
                          onClick={() =>
                            reviewApplication(application._id, "rejected")
                          }
                        >
                          <XCircle size={15} />
                          Reject
                        </button>
                      </div>

                      {isProcessing && (
                        <small>Saving your decision...</small>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <div className="admin-users-pagination">
            <span>
              Showing {applications.length} of {pagination.total} applications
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

export default AdminSellerApplicationsPanel;