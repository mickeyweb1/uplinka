
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bookmark,
  Check,
  Compass,
  ShoppingBag,
  Store,
  Trash2,
} from "lucide-react";

import {
  getActiveOpportunities,
  getSavedOpportunityIds,
  removeSavedOpportunity,
} from "../../data/individualOpportunities.js";

import {
  getMyCampaignApplications,
} from "../../data/campaignApplications.js";

function formatNaira(value) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatReward(opportunity) {
  if (opportunity.rewardType === "percentage") {
    return `${opportunity.rewardValue}% commission per verified sale`;
  }

  return `${formatNaira(opportunity.rewardValue)} per verified sale`;
}

function PromotionsPage() {
  const [opportunities, setOpportunities] = useState([]);
  const [savedIds, setSavedIds] = useState(
    () => getSavedOpportunityIds()
  );

  const [applications, setApplications] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadOpportunities() {
      setIsLoading(true);
      setLoadError("");

      try {
  const [opportunityResults, applicationResults] =
    await Promise.all([
      getActiveOpportunities(),
      getMyCampaignApplications(),
    ]);

  if (!cancelled) {
    setOpportunities(opportunityResults);
    setApplications(applicationResults);
  }
} catch (error) {
  if (!cancelled) {
    setLoadError(
      error.message || "Unable to load your promotions."
    );
  }
} finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadOpportunities();

    return () => {
      cancelled = true;
    };
  }, []);

  const savedOpportunities = opportunities.filter(
    (opportunity) => savedIds.includes(opportunity.id)
  );

  function handleRemove(id) {
    setSavedIds(removeSavedOpportunity(id));
  }

  return (
    <section className="promotions-page">
      <div className="promotions-heading">
        <div>
          <p className="dashboard-eyebrow">
            INDIVIDUAL WORKSPACE
          </p>

          <h2>My Promotions</h2>

          <p>
            Review the active campaigns you have saved.
          </p>
        </div>

        <Link
          to="/dashboard/individual/discover"
          className="discover-saved-link"
        >
          <Compass size={17} />
          Discover more
        </Link>
      </div>

      <div className="promotions-preview-note">
        <Bookmark size={18} />

        <p>
          Saved opportunities are stored in this browser.
          Saving one does not mean you have joined a campaign
          or been approved by a business. Campaigns that are
          no longer active will not appear in this list.
        </p>
      </div>

      <div className="promotions-summary">
        <div>
          <span>Saved active opportunities</span>
          <strong>{savedOpportunities.length}</strong>
        </div>

        <div className="promotions-summary__icon">
          <Bookmark size={22} />
        </div>
      </div>

      <div className="promotions-list-heading">
        <div>
          <h3>Your saved opportunities</h3>
          <p>Campaigns you may want to review.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="dashboard-empty-state">
          <div className="dashboard-empty-state__icon">
            <Bookmark size={25} />
          </div>

          <h3>Loading saved opportunities...</h3>
          <p>Checking your saved campaigns.</p>
        </div>
      ) : loadError ? (
        <div className="dashboard-empty-state" role="alert">
          <h3>Unable to load saved opportunities</h3>
          <p>{loadError}</p>
        </div>
      ) : savedOpportunities.length > 0 ? (
        <div className="promotions-list">
          {savedOpportunities.map((opportunity) => {
            const Icon =
              opportunity.category === "products"
                ? ShoppingBag
                : Store;

            return (
              <article
                className="promotion-saved-card"
                key={opportunity.id}
              >
                <div className="promotion-saved-card__icon">
                  <Icon size={23} />
                </div>

                <div className="promotion-saved-card__content">
                  <div className="promotion-saved-card__labels">
                    <span>{opportunity.type}</span>

                    <span className="promotion-saved-status">
                      <Check size={13} />
                      Saved
                    </span>
                  </div>

                  <h3>{opportunity.title}</h3>

                  <p className="promotion-saved-card__business">
                    {opportunity.businessName}
                  </p>

                  <p>{opportunity.description}</p>

                  <div className="promotion-saved-card__reward">
                    Commission: {formatReward(opportunity)}
                  </div>
                </div>

                <button
                  type="button"
                  className="promotion-remove-button"
                  onClick={() => handleRemove(opportunity.id)}
                  aria-label={`Remove ${opportunity.title}`}
                  title="Remove saved opportunity"
                >
                  <Trash2 size={18} />
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="dashboard-empty-state promotions-empty">
          <div className="dashboard-empty-state__icon">
            <Bookmark size={25} />
          </div>

          <h3>
            {savedIds.length > 0
              ? "No saved campaigns are currently active"
              : "You haven't saved any opportunities"}
          </h3>

          <p>
            Visit Discover to explore currently active campaigns.
          </p>

          <Link
            to="/dashboard/individual/discover"
            className="button"
          >
            Explore opportunities
            <ArrowRight size={17} />
          </Link>
        </div>
      )}

      
<div className="promotions-list-heading">
  <div>
    <h3>My Campaign Applications</h3>
    <p>Track the decisions on campaigns you applied to join.</p>
  </div>
</div>

{applications.length > 0 ? (
  <div className="promotions-list">
    {applications.map((application) => (
      <article
        className="promotion-saved-card"
        key={application.id}
      >
        <div className="promotion-saved-card__icon">
          <Bookmark size={23} />
        </div>

        <div className="promotion-saved-card__content">
          <div className="promotion-saved-card__labels">
            <span>Campaign application</span>

            <span className={`promotion-application-status is-${application.status}`}>
              {application.status === "pending"
  ? "Awaiting business review"
  : application.status === "approved"
    ? "Approved"
    : application.status === "removed"
      ? "Participation ended"
      : "Rejected"}
            </span>
          </div>

          <h3>{application.campaignTitle || "Campaign unavailable"}</h3>

          <p className="promotion-saved-card__business">
            {application.businessName}
          </p>

          {application.reviewNote && (
            <p>{application.reviewNote}</p>
          )}

          <small>
            Applied {new Date(application.createdAt).toLocaleDateString("en-NG")}
          </small>
        </div>
      </article>
    ))}
  </div>
) : (
  <div className="dashboard-empty-state">
    <div className="dashboard-empty-state__icon">
      <Bookmark size={25} />
    </div>

    <h3>No campaign applications yet</h3>

    <p>
      When you apply to a campaign, its review status will appear here.
    </p>

    <Link
      to="/dashboard/individual/discover"
      className="button"
    >
      Discover campaigns
      <ArrowRight size={17} />
    </Link>
  </div>
)}

    </section>
  );
}

export default PromotionsPage;
