import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Send,
  X,
} from "lucide-react";

import { apiRequest } from "../../services/api.js";

function formatNaira(value) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(value || 0);
}

function formatReward(campaign) {
  return campaign.rewardType === "percentage"
    ? `${campaign.rewardValue}% commission`
    : `${formatNaira(campaign.rewardValue)} per verified sale`;
}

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

function AdminCampaignReviewsPanel({ search = "" }) {
  const [campaigns, setCampaigns] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState(null);

  const [rejectingId, setRejectingId] = useState(null);
  const [reviewNote, setReviewNote] = useState("");

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCampaigns = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const result = await apiRequest(
        "/api/admin/campaigns?status=pending&limit=50"
      );

      setCampaigns(
        Array.isArray(result.campaigns)
          ? result.campaigns
          : []
      );
    } catch (error) {
      setError(
        error.message || "Unable to load campaigns for review."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  const filteredCampaigns = campaigns.filter((campaign) => {
    const owner = campaign.owner || {};

    const searchable = [
      campaign.title,
      campaign.description,
      campaign.productName,
      campaign.product?.name,
      owner.name,
      owner.email,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchable.includes(search.toLowerCase());
  });

  async function submitReview(campaignId, status, note = "") {
    setError("");
    setNotice("");
    setReviewingId(campaignId);

    try {
      await apiRequest(
        `/api/admin/campaigns/${encodeURIComponent(campaignId)}/review`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status,
            reviewNote: note,
          }),
        }
      );

      setCampaigns((current) =>
        current.filter(
          (campaign) => campaign._id !== campaignId
        )
      );

      setRejectingId(null);
      setReviewNote("");

      setNotice(
        status === "active"
          ? "Campaign approved successfully."
          : "Campaign rejected. The business can now see your feedback."
      );

      window.dispatchEvent(
        new Event("uplinka:campaigns-updated")
      );
    } catch (error) {
      setError(
        error.message || "Unable to update campaign review."
      );
    } finally {
      setReviewingId(null);
    }
  }

  function handleApprove(campaign) {
    const confirmed = window.confirm(
      `Approve "${campaign.title}"?\n\n` +
      "The campaign status will become Active."
    );

    if (!confirmed) return;

    submitReview(campaign._id, "active");
  }

  function handleReject(campaign) {
    if (reviewNote.trim().length < 10) {
      setError(
        "Please provide a rejection reason of at least 10 characters."
      );
      return;
    }

    const confirmed = window.confirm(
      `Reject "${campaign.title}"?`
    );

    if (!confirmed) return;

    submitReview(
      campaign._id,
      "rejected",
      reviewNote.trim()
    );
  }

  return (
    <section className="admin-content-section">
      <div className="admin-section-heading">
        <div>
          <h2>Campaign reviews</h2>
          <p>
            Review promotional campaigns submitted by businesses
            before approving them.
          </p>
        </div>

        <span className="admin-section-count">
          {campaigns.length} pending
        </span>
      </div>

      {notice && (
        <div className="admin-campaign-feedback is-success" role="status">
          <CheckCircle2 size={17} />
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="admin-campaign-feedback is-error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="admin-campaign-toolbar">
        <p>
          Only campaigns awaiting review appear in this queue.
        </p>

        <button
          type="button"
          onClick={loadCampaigns}
          disabled={isLoading}
        >
          <RefreshCw size={15} />
          {isLoading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {isLoading ? (
        <div className="admin-empty-state">
          <Clock3 size={26} />
          <h3>Loading campaigns</h3>
          <p>Retrieving pending business campaigns.</p>
        </div>
      ) : filteredCampaigns.length > 0 ? (
        <div className="admin-campaign-review-list">
          {filteredCampaigns.map((campaign) => {
            const owner = campaign.owner || {};
            const product = campaign.product || {};

            return (
              <article
                className="admin-review-card admin-campaign-review-card"
                key={campaign._id}
              >
                <div className="admin-review-card__top">
                  <span className="admin-record-id">
                    CAM-{campaign._id.slice(-8).toUpperCase()}
                  </span>

                  <span className="admin-status admin-status--pending">
                    Pending review
                  </span>
                </div>

                <div className="admin-campaign-review-card__heading">
                  <div>
                    <h3>{campaign.title}</h3>
                    <p>
                      Submitted {formatDate(campaign.createdAt)}
                    </p>
                  </div>

                  <div className="admin-campaign-review-card__reward">
                    {formatReward(campaign)}
                  </div>
                </div>

                <div className="admin-campaign-review-card__business">
                  <strong>
                    {owner.name || "Business account"}
                  </strong>
                  {owner.email && <span>{owner.email}</span>}
                </div>

                <div className="admin-campaign-review-card__product">
                  <span>Linked listing</span>
                  <strong>
                    {campaign.productName || product.name || "Unavailable"}
                  </strong>
                  <small>
                    {campaign.productType === "service"
                      ? "Service"
                      : "Product"}
                  </small>
                </div>

                <div className="admin-campaign-review-card__description">
                  <strong>Campaign description</strong>
                  <p>{campaign.description}</p>
                </div>

                <div className="admin-campaign-review-card__description">
                  <strong>Promoter requirements</strong>
                  <p>{campaign.requirements}</p>
                </div>

                <div className="admin-campaign-review-card__policy">
                  <strong>Promoter approval:</strong>
                  <span>Manual business approval</span>
                </div>

                {rejectingId === campaign._id ? (
                  <div className="admin-campaign-reject-form">
                    <label htmlFor={`reject-note-${campaign._id}`}>
                      Reason for rejection
                    </label>

                    <textarea
                      id={`reject-note-${campaign._id}`}
                      value={reviewNote}
                      onChange={(event) =>
                        setReviewNote(event.target.value)
                      }
                      placeholder="Explain what the business needs to correct..."
                      rows={4}
                      maxLength={1000}
                    />

                    <span>
                      {reviewNote.trim().length}/1000 characters
                      (minimum 10)
                    </span>

                    <div className="admin-review-card__actions">
                      <button
                        type="button"
                        className="admin-action-button admin-action-button--danger"
                        onClick={() => handleReject(campaign)}
                        disabled={reviewingId === campaign._id}
                      >
                        {reviewingId === campaign._id
                          ? "Rejecting..."
                          : "Confirm rejection"}
                      </button>

                      <button
                        type="button"
                        className="admin-action-button admin-action-button--secondary"
                        onClick={() => {
                          setRejectingId(null);
                          setReviewNote("");
                          setError("");
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="admin-review-card__actions">
                    <button
                      type="button"
                      className="admin-action-button admin-action-button--success"
                      onClick={() => handleApprove(campaign)}
                      disabled={reviewingId === campaign._id}
                    >
                      <CheckCircle2 size={14} />
                      Approve
                    </button>

                    <button
                      type="button"
                      className="admin-action-button admin-action-button--danger"
                      onClick={() => {
                        setRejectingId(campaign._id);
                        setReviewNote("");
                        setError("");
                      }}
                      disabled={reviewingId === campaign._id}
                    >
                      <X size={14} />
                      Reject
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="admin-empty-state">
          <Send size={27} />
          <h3>Nothing to review</h3>
          <p>
            {search
              ? "No pending campaigns match your search."
              : "There are currently no campaigns waiting for approval."}
          </p>
        </div>
      )}
    </section>
  );
}

export default AdminCampaignReviewsPanel;
