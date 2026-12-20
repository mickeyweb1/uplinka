
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Users,
  XCircle,
  RefreshCw,
  Search,
  UserCheck,
  UserMinus,
} from "lucide-react";

import {
  getBusinessCampaignApplications,
  reviewCampaignApplication,
} from "../../data/campaignApplications.js";

import {
  getBusinessCampaigns,
} from "../../data/businessCampaigns.js";

const filters = [
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "Removed", value: "removed" },
  { label: "All", value: "all" },
];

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
  const [campaigns, setCampaigns] = useState([]);

  const [activeFilter, setActiveFilter] = useState("pending");
  const [selectedCampaign, setSelectedCampaign] = useState("all");
  const [search, setSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");

  const [reviewingId, setReviewingId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setIsLoading(true);
      setLoadError("");

      try {
        const [applicationResults, campaignResults] =
          await Promise.all([
            getBusinessCampaignApplications(),
            getBusinessCampaigns(),
          ]);

        if (!cancelled) {
          setApplications(applicationResults);
          setCampaigns(campaignResults);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error.message || "Unable to load promoter information."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const counts = useMemo(() => ({
    pending: applications.filter(
      (item) => item.status === "pending"
    ).length,

    approved: applications.filter(
      (item) => item.status === "approved"
    ).length,

    rejected: applications.filter(
      (item) => item.status === "rejected"
    ).length,

    removed: applications.filter(
      (item) => item.status === "removed"
    ).length,
  }), [applications]);

  const filteredApplications = useMemo(() => {
    const q = search.trim().toLowerCase();

    return applications.filter((application) => {
      const matchesStatus =
        activeFilter === "all" ||
        application.status === activeFilter;

      const matchesCampaign =
        selectedCampaign === "all" ||
        application.campaignId === selectedCampaign;

      const searchable = [
        application.applicantName,
        application.campaignTitle,
        application.message,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        matchesStatus &&
        matchesCampaign &&
        searchable.includes(q)
      );
    });
  }, [
    applications,
    activeFilter,
    selectedCampaign,
    search,
  ]);

  async function handleReview(application, status) {
    let reviewNote = "";

    if (status === "removed") {
      const answer = window.prompt(
        `Why are you ending ${application.applicantName}'s participation?`
      );

      if (answer === null) return;

      reviewNote = answer.trim();

      if (reviewNote.length < 10) {
        setNotice("");
        setLoadError(
          "Please provide a reason containing at least 10 characters."
        );
        return;
      }
    }

    const action =
      status === "approved"
        ? "approve"
        : status === "rejected"
          ? "reject"
          : "end participation for";

    const confirmed = window.confirm(
      `${action} ${application.applicantName} in "${application.campaignTitle}"?`
    );

    if (!confirmed) return;

    setReviewingId(application.id);
    setNotice("");
    setLoadError("");

    try {
      const updated = await reviewCampaignApplication(
        application.id,
        status,
        reviewNote
      );

      setApplications((current) =>
        current.map((item) =>
          item.id === updated.id ? updated : item
        )
      );

      setNotice(
        status === "approved"
          ? "Promoter approved successfully."
          : status === "rejected"
            ? "Application rejected."
            : "Promoter participation has ended."
      );
    } catch (error) {
      setLoadError(
        error.message || "Unable to update this application."
      );
    } finally {
      setReviewingId(null);
    }
  }

  function statusLabel(status) {
    const labels = {
      pending: "Pending review",
      approved: "Approved promoter",
      rejected: "Rejected",
      removed: "Participation ended",
    };

    return labels[status] || status;
  }

  return (
    <section className="business-promoters-page">
      <div className="business-campaigns-heading">
        <div>
          <p className="dashboard-eyebrow">
            BUSINESS WORKSPACE
          </p>

          <h2>Promoter Management</h2>

          <p>
            Review applications and manage individuals
            participating in your campaigns.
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
          Approved promoters are permitted to participate
          in the campaign. Ending participation changes
          their application status but does not delete
          its history.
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

      <div className="business-promoter-stats">
        <article>
          <Clock3 size={19} />
          <span>Pending</span>
          <strong>{counts.pending}</strong>
        </article>

        <article>
          <UserCheck size={19} />
          <span>Approved promoters</span>
          <strong>{counts.approved}</strong>
        </article>

        <article>
          <XCircle size={19} />
          <span>Rejected</span>
          <strong>{counts.rejected}</strong>
        </article>

        <article>
          <UserMinus size={19} />
          <span>Ended</span>
          <strong>{counts.removed}</strong>
        </article>
      </div>

      <div className="business-promoters-toolbar">
        <label className="business-promoters-search">
          <Search size={17} />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search promoters or campaigns..."
          />
        </label>

        <select
          value={selectedCampaign}
          onChange={(event) =>
            setSelectedCampaign(event.target.value)
          }
          aria-label="Filter by campaign"
        >
          <option value="all">All campaigns</option>

          {campaigns.map((campaign) => (
            <option key={campaign.id} value={campaign.id}>
              {campaign.title}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setReloadKey((value) => value + 1)}
          disabled={isLoading}
        >
          <RefreshCw size={15} />
          {isLoading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <div className="business-product-filters">
        {filters.map((filter) => (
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
                : counts[filter.value]}
            </span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="business-product-empty">
          <Clock3 size={27} />
          <h3>Loading promoters...</h3>
          <p>Retrieving campaign participation records.</p>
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
                  {statusLabel(application.status)}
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
                  <strong>
                    {application.status === "removed"
                      ? "Reason participation ended"
                      : "Review note"}
                  </strong>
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

              {application.status === "approved" && (
                <div className="business-promoters-actions">
                  <button
                    type="button"
                    className="is-danger"
                    disabled={reviewingId === application.id}
                    onClick={() =>
                      handleReview(application, "removed")
                    }
                  >
                    <UserMinus size={16} />
                    End participation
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
              : "No promoters found"}
          </h3>

          <p>
            Try another campaign or status filter.
            New campaign applications will appear here.
          </p>
        </div>
      )}
    </section>
  );
}

export default BusinessPromotersPage;
