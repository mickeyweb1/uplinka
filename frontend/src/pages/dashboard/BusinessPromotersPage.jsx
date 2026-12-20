
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Users,
  XCircle,
  RefreshCw,
} from "lucide-react";

import {
  getBusinessCampaignApplications,
  reviewCampaignApplication,
} from "../../data/campaignApplications.js";

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function BusinessPromotersPage() {
  const [applications, setApplications] = useState([]);
  const [activeFilter, setActiveFilter] = useState("pending");

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [reviewingId, setReviewingId] = useState(null);
  const [notice, setNotice] = useState("");

  async function loadApplications() {
    setIsLoading(true);
    setLoadError("");

    try {
      const result = await getBusinessCampaignApplications();
      setApplications(result);
    } catch (error) {
      setLoadError(
        error.message || "Unable to load campaign applications."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, []);

  const filteredApplications = useMemo(() => {
    if (activeFilter === "all") return applications;

    return applications.filter(
      (application) => application.status === activeFilter
    );
  }, [applications, activeFilter]);

  const pendingCount = applications.filter(
    (item) => item.status === "pending"
  ).length;

  async function handleReview(application, status) {
    const action = status === "approved" ? "approve" : "reject";

    const confirmed = window.confirm(
      `${action === "approve" ? "Approve" : "Reject"} ${application.applicantName}'s application for "${application.campaignTitle}"?`
    );

    if (!confirmed) return;

    setReviewingId(application.id);
    setNotice("");
    setLoadError("");

    try {
      const updated = await reviewCampaignApplication(
        application.id,
        status
      );

      setApplications((current) =>
        current.map((item) =>
          item.id === updated.id ? updated : item
        )
      );

      setNotice(
        status === "approved"
          ? "Promoter application approved."
          : "Promoter application rejected."
      );
    } catch (error) {
      setLoadError(
        error.message || "Unable to review this application."
      );
    } finally {
      setReviewingId(null);
    }
  }

  return (
    <section className="business-promoters-page">
      <div className="business-campaigns-heading">
        <div>
          <p className="dashboard-eyebrow">
            BUSINESS WORKSPACE
          </p>

          <h2>Promoter applications</h2>

          <p>
            Review individuals who want to participate
            in your active campaigns.
          </p>
        </div>

        <Link
          to="/dashboard/business"
          className="business-products-back"
        >
          <ArrowLeft size={17} />
          Dashboard
        </Link>
      </div>

      <div className="business-campaigns-notice">
        <Users size={19} />
        <p>
          Approving an application allows the individual
          to participate in your campaign. Sales attribution
          and commission payments are separate features.
        </p>
      </div>

      {notice && (
        <div
          className="business-products-message is-success"
          role="status"
        >
          <CheckCircle2 size={17} />
          {notice}
        </div>
      )}

      {loadError && (
        <div
          className="business-products-message is-error"
          role="alert"
        >
          {loadError}
        </div>
      )}

      <div className="business-promoters-toolbar">
        <div>
          <strong>{pendingCount}</strong>
          <span> waiting for your review</span>
        </div>

        <button
          type="button"
          onClick={loadApplications}
          disabled={isLoading}
        >
          <RefreshCw size={15} />
          {isLoading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <div className="business-product-filters">
        {[
          { label: "Pending", value: "pending" },
          { label: "Approved", value: "approved" },
          { label: "Rejected", value: "rejected" },
          { label: "All", value: "all" },
        ].map((filter) => (
          <button
            key={filter.value}
            type="button"
            className={
              activeFilter === filter.value ? "active" : ""
            }
            aria-pressed={activeFilter === filter.value}
            onClick={() => setActiveFilter(filter.value)}
          >
            {filter.label}
            <span className="business-filter-count">
              {filter.value === "all"
                ? applications.length
                : applications.filter(
                    (item) => item.status === filter.value
                  ).length}
            </span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="business-product-empty">
          <Clock3 size={27} />
          <h3>Loading applications...</h3>
          <p>Retrieving promoter applications.</p>
        </div>
      ) : filteredApplications.length > 0 ? (
        <div className="business-promoters-list">
          {filteredApplications.map((application) => (
            <article
              className="business-campaign-card"
              key={application.id}
            >
              <div className="business-campaign-card__top">
                <span
                  className={`business-campaign-status business-campaign-status--${application.status}`}
                >
                  {application.status === "pending"
                    ? "Pending review"
                    : application.status === "approved"
                      ? "Approved"
                      : "Rejected"}
                </span>

                <span>
                  {formatDate(application.createdAt)}
                </span>
              </div>

              <h4>{application.applicantName}</h4>

              <p className="business-campaign-card__product">
                Campaign: {application.campaignTitle || "Unavailable"}
              </p>

              {application.message && (
                <div className="business-promoter-message">
                  <strong>Application message</strong>
                  <p>{application.message}</p>
                </div>
              )}

              {application.reviewNote && (
                <div className="business-promoter-message">
                  <strong>Review note</strong>
                  <p>{application.reviewNote}</p>
                </div>
              )}

              {application.status === "pending" && (
                <div className="business-promoters-actions">
                  <button
                    type="button"
                    disabled={reviewingId === application.id}
                    onClick={() =>
                      handleReview(application, "approved")
                    }
                  >
                    <CheckCircle2 size={16} />
                    Approve
                  </button>

                  <button
                    type="button"
                    className="is-danger"
                    disabled={reviewingId === application.id}
                    onClick={() =>
                      handleReview(application, "rejected")
                    }
                  >
                    <XCircle size={16} />
                    Reject
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="business-product-empty">
          <Users size={28} />

          <h3>
            {activeFilter === "pending"
              ? "No applications waiting for review"
              : "No applications found"}
          </h3>

          <p>
            When individuals apply to your active campaigns,
            their applications will appear here.
          </p>
        </div>
      )}
    </section>
  );
}

export default BusinessPromotersPage;
