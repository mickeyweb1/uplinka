import { useEffect, useState } from "react";

import {
  ArrowUpRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  MapPin,
  MessageCircle,
  Package,
  Search,
  ShoppingBag,
  Store,
  X,
  ShoppingCart
} from "lucide-react";

import PublicLayout from "../../layouts/PublicLayout.jsx";
import { apiRequest } from "../../services/api.js";
import { useCart } from "../../context/CartContext.jsx";

import "../../styles/marketplace.css";

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2,
});

function formatPrice(listing) {
  if (
    listing.priceMode === "quote" ||
    listing.price === null ||
    listing.price === undefined
  ) {
    return "Price on request";
  }

  const price = Number(listing.price);

  return Number.isFinite(price)
    ? naira.format(price)
    : "Price on request";
}

function getWhatsAppNumber(value) {
  let number = String(value || "").replace(/\D/g, "");

  if (number.startsWith("0")) {
    number = `234${number.slice(1)}`;
  }

  return number;
}

function getSellerLocation(seller) {
  return [seller?.city, seller?.state].filter(Boolean).join(", ");
}

function MarketplacePage() {
  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);

  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const { addItem } = useCart();

const [selectedVariantId, setSelectedVariantId] = useState("");
const [cartNotice, setCartNotice] = useState("");
  const [sort, setSort] = useState("newest");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 16,
    total: 0,
    totalPages: 0,
  });

  const [selectedListing, setSelectedListing] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Marketplace | Uplinka";

    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "16",
          sort,
        });

        if (search.trim()) {
          params.set("search", search.trim());
        }

        if (type !== "all") {
          params.set("type", type);
        }

        if (category) {
          params.set("category", category);
        }

        const result = await apiRequest(
          `/api/marketplace?${params.toString()}`
        );

        if (cancelled) return;

        setListings(
          Array.isArray(result.listings) ? result.listings : []
        );

        setCategories(
          Array.isArray(result.categories) ? result.categories : []
        );

        setPagination(
          result.pagination || {
            page: 1,
            limit: 16,
            total: 0,
            totalPages: 0,
          }
        );
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Unable to load marketplace listings."
          );
          setListings([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
}, [page, search, type, category, sort, reloadKey]);

  function updateType(nextType) {
    setType(nextType);
    setPage(1);
  }

  function updateCategory(event) {
    setCategory(event.target.value);
    setPage(1);
  }

  function updateSort(event) {
    setSort(event.target.value);
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setType("all");
    setCategory("");
    setSort("newest");
    setPage(1);
  }

  const totalPages = Math.max(1, pagination.totalPages || 1);

  function openListing(listing) {
  setSelectedListing(listing);

  const firstAvailable = (listing.variants || []).find(
    (variant) =>
      variant.id && Number(variant.quantity) > 0
  );

  setSelectedVariantId(firstAvailable?.id || "");
  setCartNotice("");
}

const selectedVariant = selectedListing?.variants?.find(
  (variant) => variant.id === selectedVariantId
);

const canAddToCart =
  selectedListing?.priceMode === "fixed" &&
  (
    !selectedListing.hasVariants ||
    Number(selectedVariant?.quantity) > 0
  );

function handleAddToCart() {
  if (!selectedListing) return;

  const result = addItem(selectedListing, {
    variantId: selectedListing.hasVariants
      ? selectedVariantId
      : "",
  });

  setCartNotice(
    result.success
      ? "Added to your shopping cart."
      : result.message
  );
}

  return (
    <PublicLayout>
      <div className="marketplace-page">
        {/* HEADER */}
        <section className="marketplace-hero">
          <div className="marketplace-hero__copy">
            <span className="marketplace-eyebrow">
              <ShoppingBag size={15} />
              UPLINKA MARKETPLACE
            </span>

            <h1>
              Discover products.
              <span> Find services.</span>
            </h1>

            <p>
              Explore products and services published by verified
              businesses across Nigeria.
            </p>
          </div>

          <div className="marketplace-hero__visual">
            <span>
              <Store size={21} />
            </span>
            <strong>Local businesses</strong>
            <small>One place to discover what they offer.</small>
          </div>
        </section>

        {/* SEARCH */}
        <section className="marketplace-controls">
          <label className="marketplace-search">
            <Search size={19} />

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search products, services, categories or businesses..."
              aria-label="Search marketplace"
            />

            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                aria-label="Clear search"
              >
                <X size={17} />
              </button>
            )}
          </label>

          <div className="marketplace-filter-row">
            <div className="marketplace-type-filters">
              {[
                { label: "Everything", value: "all" },
                { label: "Products", value: "product" },
                { label: "Services", value: "service" },
              ].map((item) => (
                <button
                  type="button"
                  key={item.value}
                  className={type === item.value ? "is-active" : ""}
                  onClick={() => updateType(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="marketplace-select-filters">
              <label>
                <span>Category</span>
                <select
                  value={category}
                  onChange={updateCategory}
                >
                  <option value="">All categories</option>

                  {categories.map((item) => (
                    <option value={item} key={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Sort by</span>
                <select
                  value={sort}
                  onChange={updateSort}
                >
                  <option value="newest">Newest first</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
              </label>
            </div>
          </div>
        </section>

        {/* LISTING HEADER */}
        <section className="marketplace-results">
          <div className="marketplace-results__heading">
            <div>
              <p className="marketplace-eyebrow">EXPLORE</p>
              <h2>Marketplace listings</h2>
              <p>
                {isLoading
                  ? "Finding available listings..."
                  : `${pagination.total} ${
                      pagination.total === 1 ? "listing" : "listings"
                    } available`}
              </p>
            </div>

            {(search || category || type !== "all" || sort !== "newest") && (
              <button
                type="button"
                className="marketplace-clear-button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="marketplace-state" aria-live="polite">
              <div className="marketplace-loader" />
              <h3>Finding listings</h3>
              <p>Loading products and services from Uplinka businesses.</p>
            </div>
          ) : error ? (
            <div className="marketplace-state is-error">
              <Package size={32} />
              <h3>We couldn't load the marketplace</h3>
              <p>{error}</p>

              <button
                type="button"
                onClick={() => setReloadKey((current) => current + 1)}
              >
                Try again
              </button>
            </div>
          ) : listings.length === 0 ? (
            <div className="marketplace-state">
              <Package size={34} />
              <h3>No listings found</h3>
              <p>
                There are no published listings matching these filters.
                Try another search or category.
              </p>

              <button type="button" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <div className="marketplace-grid">
                {listings.map((listing) => {
                  const location = getSellerLocation(listing.seller);

                  return (
                    <article
                      className="marketplace-card"
                      key={listing.id}
                    >
                      <button
                        type="button"
                        className="marketplace-card__image"
                      onClick={() => openListing(listing)}
                        aria-label={`View ${listing.name}`}
                      >
                        {listing.imageUrl ? (
                          <img
                            src={listing.imageUrl}
                            alt={listing.name}
                            loading="lazy"
                          />
                        ) : (
                          <span className="marketplace-image-placeholder">
                            {listing.type === "service" ? (
                              <Store size={35} />
                            ) : (
                              <Package size={35} />
                            )}
                            <small>Image not available</small>
                          </span>
                        )}

                        <span className="marketplace-card__type">
                          {listing.type === "service" ? "Service" : "Product"}
                        </span>
                      </button>

                      <div className="marketplace-card__body">
                        <div className="marketplace-card__category">
                          {listing.category}
                        </div>

                        <h3>{listing.name}</h3>

                        <p className="marketplace-card__description">
                          {listing.description}
                        </p>

                        <div className="marketplace-card__price-row">
                          <strong>{formatPrice(listing)}</strong>

                          {listing.hasVariants &&
                            listing.variants?.length > 0 && (
                              <span>
                                {listing.variants.length} options
                              </span>
                            )}
                        </div>

                        <div className="marketplace-card__seller">
                          <span className="marketplace-seller-logo">
                            {listing.seller.logoUrl ? (
                              <img
                                src={listing.seller.logoUrl}
                                alt=""
                                loading="lazy"
                              />
                            ) : (
                              <Store size={16} />
                            )}
                          </span>

                          <div>
                            <strong>
                              {listing.seller.name}
                              {listing.seller.verified && (
                                <BadgeCheck
                                  size={14}
                                  aria-label="Verified business"
                                />
                              )}
                            </strong>

                            {location && (
                              <small>
                                <MapPin size={12} />
                                {location}
                              </small>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          className="marketplace-card__button"
                         onClick={() => openListing(listing)}
                        >
                          View listing
                          <ArrowUpRight size={16} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* PAGINATION */}
              {totalPages > 1 && (
                <div className="marketplace-pagination">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    <ChevronLeft size={17} />
                    Previous
                  </button>

                  <span>
                    Page <strong>{page}</strong> of{" "}
                    <strong>{totalPages}</strong>
                  </span>

                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                    <ChevronRight size={17} />
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* LISTING DETAILS */}
        {selectedListing && (
          <div className="marketplace-modal-layer">
            <button
              type="button"
              className="marketplace-modal-backdrop"
              aria-label="Close listing details"
              onClick={() => setSelectedListing(null)}
            />

            <section
              className="marketplace-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="marketplace-modal-title"
            >
              <div className="marketplace-modal__heading">
                <span className="marketplace-eyebrow">
                  {selectedListing.type === "service"
                    ? "SERVICE DETAILS"
                    : "PRODUCT DETAILS"}
                </span>

                <button
                  type="button"
                  onClick={() => setSelectedListing(null)}
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="marketplace-modal__image">
                {selectedListing.imageUrl ? (
                  <img
                    src={selectedListing.imageUrl}
                    alt={selectedListing.name}
                  />
                ) : (
                  <Package size={45} />
                )}
              </div>

              <div className="marketplace-modal__content">
                <span className="marketplace-card__category">
                  {selectedListing.category}
                </span>

                <h2 id="marketplace-modal-title">
                  {selectedListing.name}
                </h2>

                <strong className="marketplace-modal__price">
                  {formatPrice(selectedListing)}
                </strong>

                <p className="marketplace-modal__description">
                  {selectedListing.description}
                </p>

                {selectedListing.hasVariants &&
                  selectedListing.variants?.length > 0 && (
                    <div className="marketplace-modal__variants">
                      <strong>Available options</strong>

                      {selectedListing.hasVariants && (
  <label className="marketplace-variant-picker">
    <strong>Choose an option</strong>

    <select
      value={selectedVariantId}
      onChange={(event) => {
        setSelectedVariantId(event.target.value);
        setCartNotice("");
      }}
    >
      <option value="">Select an option</option>

      {(selectedListing.variants || []).map((variant, index) => {
        const label = variant.attributes?.length
          ? variant.attributes
              .map((item) => `${item.name}: ${item.value}`)
              .join(" · ")
          : `Option ${index + 1}`;

        return (
          <option
            key={variant.id}
            value={variant.id}
            disabled={Number(variant.quantity) < 1}
          >
            {label} — {variant.quantity} available
          </option>
        );
      })}
    </select>
  </label>
)}
                    </div>
                  )}

                <div className="marketplace-modal__seller">
                  <div className="marketplace-seller-logo marketplace-seller-logo--large">
                    {selectedListing.seller.logoUrl ? (
                      <img
                        src={selectedListing.seller.logoUrl}
                        alt=""
                      />
                    ) : (
                      <Store size={20} />
                    )}
                  </div>

                  <div>
                    <strong>
                      {selectedListing.seller.name}
                      {selectedListing.seller.verified && (
                        <BadgeCheck size={15} />
                      )}
                    </strong>

                    {getSellerLocation(selectedListing.seller) && (
                      <small>
                        <MapPin size={13} />
                        {getSellerLocation(selectedListing.seller)}
                      </small>
                    )}
                  </div>
                </div>

                <div className="marketplace-modal__actions">
                  {selectedListing.priceMode === "fixed" && (
  <button
    type="button"
    className="marketplace-contact-button"
    onClick={handleAddToCart}
    disabled={!canAddToCart}
  >
    <ShoppingCart size={17} />
    Add to cart
  </button>
)}

{cartNotice && (
  <p className="marketplace-cart-notice" role="status">
    {cartNotice}
  </p>
)}
                  {getWhatsAppNumber(
                    selectedListing.seller.whatsappNumber ||
                      selectedListing.seller.phone
                  ) && (
                    <a
                      className="marketplace-contact-button"
                      href={`https://wa.me/${getWhatsAppNumber(
                        selectedListing.seller.whatsappNumber ||
                          selectedListing.seller.phone
                      )}?text=${encodeURIComponent(
                        `Hello ${selectedListing.seller.name}, I'm interested in ${selectedListing.name}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle size={17} />
                      Contact seller on WhatsApp
                      <ArrowUpRight size={16} />
                    </a>
                  )}

                  {selectedListing.seller.storeSlug && (
                    <a
                      className="marketplace-store-button"
                      href={`/store/${encodeURIComponent(
                        selectedListing.seller.storeSlug
                      )}`}
                    >
                      <Store size={17} />
                      Visit business storefront
                    </a>
                  )}
                </div>

                     <p className="marketplace-modal__note">
  Checkout is running in Paystack test mode.
  Delivery fees are arranged separately with the seller.
</p>
              </div>
            </section>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

export default MarketplacePage;
