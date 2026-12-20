
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bookmark,
  Check,
  Compass,
  Info,
  Search,
  ShoppingBag,
  Store,
} from "lucide-react";

import {
  getActiveOpportunities,
  getSavedOpportunityIds,
  saveOpportunity,
} from "../../data/individualOpportunities.js";

const categories = [
  { label: "All opportunities", value: "all" },
  { label: "Products", value: "products" },
  { label: "Services", value: "services" },
];

const categoryIcons = {
  products: ShoppingBag,
  services: Store,
};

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

function DiscoverPage() {
  const [opportunities, setOpportunities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");

  const [savedIds, setSavedIds] = useState(
    () => getSavedOpportunityIds()
  );

  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadOpportunities() {
      setIsLoading(true);
      setLoadError("");

      try {
        const result = await getActiveOpportunities();

        if (!cancelled) {
          setOpportunities(result);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error.message || "Unable to load active opportunities."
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
  }, [reloadKey]);

  const filteredOpportunities = opportunities.filter(
    (opportunity) => {
      const matchesCategory =
        activeCategory === "all" ||
        opportunity.category === activeCategory;

      const searchText = [
        opportunity.title,
        opportunity.businessName,
        opportunity.description,
        opportunity.productName,
        opportunity.productCategory,
        opportunity.type,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(
        search.trim().toLowerCase()
      );

      return matchesCategory && matchesSearch;
    }
  );

  function handleSave(id) {
    const updatedIds = saveOpportunity(id);

    setSavedIds(updatedIds);
    setNotice("Opportunity saved to My Promotions.");
  }

  return (
    <section className="discover-page">
      <div className="discover-heading">
        <div>
          <p className="dashboard-eyebrow">
            INDIVIDUAL WORKSPACE
          </p>

          <h2>Discover opportunities</h2>

          <p>
            Explore active promotional campaigns approved
            by Uplinka.
          </p>
        </div>

        <Link
          to="/dashboard/individual/promotions"
          className="discover-saved-link"
        >
          <Bookmark size={17} />
          My Promotions
          <span>{savedIds.length}</span>
        </Link>
      </div>

      <div className="discover-preview-note">
        <Info size={19} />

        <p>
          Only campaigns approved by Uplinka administrators
          appear here. Saving an opportunity does not mean
          you have joined the campaign.
        </p>
      </div>

      <div className="discover-toolbar">
        <label className="discover-search">
          <Search size={19} />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search opportunities..."
            aria-label="Search opportunities"
          />
        </label>

        <div
          className="discover-filters"
          aria-label="Filter opportunities by category"
        >
          {categories.map((category) => (
            <button
              key={category.value}
              type="button"
              className={
                activeCategory === category.value ? "active" : ""
              }
              aria-pressed={activeCategory === category.value}
              onClick={() => setActiveCategory(category.value)}
            >
              {category.label}
            </button>
          ))}
        </div>
      </div>

      <div className="discover-results-heading">
        <div>
          <h3>Available opportunities</h3>
          <p>
            {filteredOpportunities.length}{" "}
            {filteredOpportunities.length === 1
              ? "opportunity"
              : "opportunities"}{" "}
            shown
          </p>
        </div>
      </div>

      {notice && (
        <p className="discover-feedback" role="status">
          <Check size={16} />
          {notice}
        </p>
      )}

      {isLoading ? (
        <div className="dashboard-empty-state" aria-live="polite">
          <div className="dashboard-empty-state__icon">
            <Compass size={25} />
          </div>
          <h3>Loading opportunities...</h3>
          <p>Finding active campaigns for you.</p>
        </div>
      ) : loadError ? (
        <div className="dashboard-empty-state" role="alert">
          <div className="dashboard-empty-state__icon">
            <Info size={25} />
          </div>
          <h3>Unable to load opportunities</h3>
          <p>{loadError}</p>
          <button
            type="button"
            className="button"
            onClick={() => setReloadKey((value) => value + 1)}
          >
            Try again
            <ArrowRight size={16} />
          </button>
        </div>
      ) : filteredOpportunities.length > 0 ? (
        <div className="discover-grid">
          {filteredOpportunities.map((opportunity) => {
            const Icon =
              categoryIcons[opportunity.category] || Compass;

            const isSaved = savedIds.includes(opportunity.id);

            const requirements = String(
              opportunity.requirements || ""
            )
              .split(/\r?\n/)
              .map((item) => item.trim())
              .filter(Boolean);

            return (
              <article
                className="opportunity-card"
                key={opportunity.id}
              >
                <div className="opportunity-card__top">
                  <div className="opportunity-card__icon">
                    <Icon size={23} />
                  </div>

                  <span className="opportunity-demo-label">
                    Active campaign
                  </span>
                </div>

                <p className="opportunity-card__business">
                  {opportunity.businessName}
                </p>

                <span className="opportunity-card__category">
                  {opportunity.type}
                </span>

                {opportunity.productImageUrl && (
                  <img
                    className="opportunity-card__product-image"
                    src={opportunity.productImageUrl}
                    alt={opportunity.productName || "Campaign product"}
                    loading="lazy"
                  />
                )}

                <h3>{opportunity.title}</h3>

                <p className="opportunity-card__description">
                  {opportunity.description}
                </p>

                <div className="opportunity-card__product">
                  <strong>{opportunity.productName}</strong>

                  <span>
                    {opportunity.productCategory}
                    {opportunity.productPriceMode === "fixed" &&
                    opportunity.productPrice != null
                      ? ` · ${formatNaira(opportunity.productPrice)}`
                      : ""}
                  </span>

                  {opportunity.hasStockTracking && (
                    <span>
                      {opportunity.totalStock} units in stock
                    </span>
                  )}
                </div>

                <div className="opportunity-card__reward">
                  <span>Commission</span>
                  <strong>{formatReward(opportunity)}</strong>
                </div>

                {requirements.length > 0 && (
                  <div className="opportunity-card__requirements">
                    <strong>Promoter requirements</strong>

                    {requirements.map((requirement, index) => (
                      <span key={`${index}-${requirement}`}>
                        <Check size={15} />
                        {requirement}
                      </span>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  className={`opportunity-card__button${
                    isSaved ? " is-saved" : ""
                  }`}
                  disabled={isSaved}
                  onClick={() => handleSave(opportunity.id)}
                >
                  {isSaved ? (
                    <>
                      <Check size={17} />
                      Saved to My Promotions
                    </>
                  ) : (
                    <>
                      <Bookmark size={17} />
                      Save opportunity
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="dashboard-empty-state discover-empty">
          <div className="dashboard-empty-state__icon">
            <Search size={25} />
          </div>

          <h3>
            {opportunities.length === 0
              ? "No active campaigns yet"
              : "No opportunities found"}
          </h3>

          <p>
            {opportunities.length === 0
              ? "Approved business campaigns will appear here when they become active."
              : "Try another search term or choose a different category."}
          </p>

          <button
            type="button"
            className="button"
            onClick={() => {
              setSearch("");
              setActiveCategory("all");
            }}
          >
            Clear filters
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}

export default DiscoverPage;
