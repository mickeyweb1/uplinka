
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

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
  ShoppingCart,
  Store,
  X,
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

const INITIAL_PAGINATION = {
  page: 1,
  limit: 16,
  total: 0,
  totalPages: 0,
};

function formatPrice(listing) {
  if (
    listing?.priceMode === "quote" ||
    listing?.price === null ||
    listing?.price === undefined
  ) {
    return "Price on request";
  }

  const price = Number(listing.price);

  return Number.isFinite(price) && price > 0
    ? naira.format(price)
    : "Price on request";
}

function getWhatsAppNumber(value) {
  let number = String(value || "").replace(/\D/g, "");

  if (number.startsWith("0")) {
    number = `234${number.slice(1)}`;
  }

  // Only accept a plausible Nigerian/international number.
  if (number.length < 10 || number.length > 15) {
    return "";
  }

  return number;
}

function getSellerLocation(seller) {
  return [seller?.city, seller?.state]
    .filter(Boolean)
    .join(", ");
}

function getVariantLabel(variant, index) {
  if (variant?.attributes?.length) {
    return variant.attributes
      .map((attribute) => {
        return `${attribute.name}: ${attribute.value}`;
      })
      .join(" · ");
  }

  return `Option ${index + 1}`;
}

function MarketplacePage() {
  const { addItem, cartCount } = useCart();

  // Marketplace data
  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);

  // Filters
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("newest");

  // Pagination
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(
    INITIAL_PAGINATION
  );

  // Loading and errors
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Listing details modal
  const [selectedListing, setSelectedListing] = useState(null);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [cartNotice, setCartNotice] = useState("");

  // Page title
  useEffect(() => {
    const previousTitle = document.title;

    document.title = "Marketplace | Uplinka";

    return () => {
      document.title = previousTitle;
    };
  }, []);

  // Fetch marketplace listings
  useEffect(() => {
    let cancelled = false;

    const controller = new AbortController();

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
          `/api/marketplace?${params.toString()}`,
          {
            signal: controller.signal,
          }
        );

        if (cancelled) return;

        setListings(
          Array.isArray(result.listings)
            ? result.listings
            : []
        );

        setCategories(
          Array.isArray(result.categories)
            ? result.categories
            : []
        );

        setPagination({
          ...INITIAL_PAGINATION,
          ...(result.pagination || {}),
        });
      } catch (err) {
        if (cancelled || err.name === "AbortError") {
          return;
        }

        setError(
          err.message ||
            "Unable to load marketplace listings."
        );

        setListings([]);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    page,
    search,
    type,
    category,
    sort,
    reloadKey,
  ]);

  // Filter handlers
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

  // Modal handlers
  function openListing(listing) {
    if (!listing) return;

    setSelectedListing(listing);
    setCartNotice("");

    const firstAvailable = (
      listing.variants || []
    ).find(
      (variant) =>
        variant.id &&
        Number(variant.quantity) > 0
    );

    setSelectedVariantId(
      firstAvailable?.id || ""
    );
  }

  function closeListing() {
    setSelectedListing(null);
    setSelectedVariantId("");
    setCartNotice("");
  }

  // Close modal with Escape
  useEffect(() => {
    if (!selectedListing) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        closeListing();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [selectedListing]);

  // Selected variation
  const selectedVariant = useMemo(() => {
    if (!selectedListing) return null;

    return (selectedListing.variants || []).find(
      (variant) =>
        variant.id === selectedVariantId
    ) || null;
  }, [selectedListing, selectedVariantId]);

  // Check whether listing can be added to cart
const canAddToCart = useMemo(() => {
  if (!selectedListing) return false;

  if (selectedListing.priceMode !== "fixed") {
    return false;
  }

  const price = Number(selectedListing.price);

  if (!Number.isFinite(price) || price <= 0) {
    return false;
  }

  // Services do not use inventory quantities.
  if (selectedListing.type === "service") {
    return true;
  }

  // Products with variations use the selected variation's stock.
  if (selectedListing.hasVariants) {
    return Boolean(
      selectedVariant &&
      Number(selectedVariant.quantity) > 0
    );
  }

  // Single products use stockQuantity.
  return Number(selectedListing.stockQuantity ?? 0) > 0;
}, [selectedListing, selectedVariant]);

  // Add listing to cart
  function handleAddToCart() {
    if (!selectedListing) return;

    if (!canAddToCart) {
      setCartNotice(
        "Please select an available option first."
      );
      return;
    }

    const result = addItem(selectedListing, {
      variantId: selectedListing.hasVariants
        ? selectedVariantId
        : "",
    });

    if (result.success) {
      setCartNotice(
        `${selectedListing.name} added to your cart.`
      );
    } else {
      setCartNotice(
        result.message ||
          "Unable to add this listing to your cart."
      );
    }
  }

  // Pagination
  const totalPages = Math.max(
    1,
    Number(pagination.totalPages) || 1
  );

  // Derived listing information
  const hasActiveFilters =
    Boolean(search.trim()) ||
    Boolean(category) ||
    type !== "all" ||
    sort !== "newest";

  return (
    <PublicLayout>
      <div className="marketplace-page">

        {/* MARKETPLACE HERO */}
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
              Explore products and services published
              by verified businesses across Nigeria.
            </p>

            <Link
              to="/cart"
              className="marketplace-hero__cart"
            >
              <ShoppingCart size={16} />
              View cart
              {cartCount > 0 && (
                <span>{cartCount}</span>
              )}
            </Link>
          </div>

          <div className="marketplace-hero__visual">
            <span>
              <Store size={21} />
            </span>

            <strong>Local businesses</strong>

            <small>
              One place to discover what they offer.
            </small>
          </div>
        </section>

        {/* SEARCH AND FILTERS */}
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

            {/* Listing type */}
            <div className="marketplace-type-filters">
              {[
                {
                  label: "Everything",
                  value: "all",
                },
                {
                  label: "Products",
                  value: "product",
                },
                {
                  label: "Services",
                  value: "service",
                },
              ].map((item) => (
                <button
                  type="button"
                  key={item.value}
                  className={
                    type === item.value
                      ? "is-active"
                      : ""
                  }
                  aria-pressed={type === item.value}
                  onClick={() =>
                    updateType(item.value)
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Category and sorting */}
            <div className="marketplace-select-filters">

              <label>
                <span>Category</span>

                <select
                  value={category}
                  onChange={updateCategory}
                >
                  <option value="">
                    All categories
                  </option>

                  {categories.map((item) => (
                    <option
                      value={item}
                      key={item}
                    >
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
                  <option value="newest">
                    Newest first
                  </option>

                  <option value="price-low">
                    Price: low to high
                  </option>

                  <option value="price-high">
                    Price: high to low
                  </option>
                </select>
              </label>

            </div>
          </div>
        </section>

        {/* MARKETPLACE RESULTS */}
        <section className="marketplace-results">

          <div className="marketplace-results__heading">
            <div>
              <p className="marketplace-eyebrow">
                EXPLORE
              </p>

              <h2>Marketplace listings</h2>

              <p>
                {isLoading
                  ? "Finding available listings..."
                  : `${pagination.total} ${
                      pagination.total === 1
                        ? "listing"
                        : "listings"
                    } available`}
              </p>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                className="marketplace-clear-button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>

          {/* Loading */}
          {isLoading && (
            <div
              className="marketplace-state"
              aria-live="polite"
            >
              <div className="marketplace-loader" />

              <h3>Finding listings</h3>

              <p>
                Loading products and services
                from Uplinka businesses.
              </p>
            </div>
          )}

          {/* Error */}
          {!isLoading && error && (
            <div className="marketplace-state is-error">
              <Package size={32} />

              <h3>
                We couldn't load the marketplace
              </h3>

              <p>{error}</p>

              <button
                type="button"
                onClick={() =>
                  setReloadKey((current) => current + 1)
                }
              >
                Try again
              </button>
            </div>
          )}

          {/* Empty results */}
          {!isLoading &&
            !error &&
            listings.length === 0 && (
              <div className="marketplace-state">
                <Package size={34} />

                <h3>No listings found</h3>

                <p>
                  There are no published listings
                  matching these filters.
                  Try another search or category.
                </p>

                <button
                  type="button"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              </div>
            )}

          {/* Listing cards */}
          {!isLoading &&
            !error &&
            listings.length > 0 && (
              <>
                <div className="marketplace-grid">

                  {listings.map((listing) => {
                    const seller = listing.seller || {};

                    const location =
                      getSellerLocation(seller);

                    const isService =
                      listing.type === "service";

                    return (
                      <article
                        className="marketplace-card"
                        key={listing.id}
                      >

                        {/* Product image */}
                        <button
                          type="button"
                          className="marketplace-card__image"
                          onClick={() =>
                            openListing(listing)
                          }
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
                              {isService ? (
                                <Store size={35} />
                              ) : (
                                <Package size={35} />
                              )}

                              <small>
                                Image not available
                              </small>
                            </span>
                          )}

                          <span className="marketplace-card__type">
                            {isService
                              ? "Service"
                              : "Product"}
                          </span>
                        </button>

                        {/* Card details */}
                        <div className="marketplace-card__body">

                          <div className="marketplace-card__category">
                            {listing.category}
                          </div>

                          <h3>{listing.name}</h3>

                          <p className="marketplace-card__description">
                            {listing.description}
                          </p>

                          <div className="marketplace-card__price-row">
                            <strong>
                              {formatPrice(listing)}
                            </strong>

                            {listing.hasVariants &&
                              listing.variants?.length > 0 && (
                                <span>
                                  {listing.variants.length} options
                                </span>
                              )}
                          </div>

                          {/* Seller */}
                          <div className="marketplace-card__seller">

                            <span className="marketplace-seller-logo">
                              {seller.logoUrl ? (
                                <img
                                  src={seller.logoUrl}
                                  alt=""
                                  loading="lazy"
                                />
                              ) : (
                                <Store size={16} />
                              )}
                            </span>

                            <div>
                              <strong>
                                {seller.name || "Uplinka business"}

                                {seller.verified && (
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
                            onClick={() =>
                              openListing(listing)
                            }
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
                      onClick={() =>
                        setPage((current) =>
                          Math.max(1, current - 1)
                        )
                      }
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
                      onClick={() =>
                        setPage((current) =>
                          Math.min(
                            totalPages,
                            current + 1
                          )
                        )
                      }
                    >
                      Next
                      <ChevronRight size={17} />
                    </button>

                  </div>
                )}
              </>
            )}
        </section>

        {/* LISTING DETAILS MODAL */}
        {selectedListing && (
          <div className="marketplace-modal-layer">

            {/* Backdrop */}
            <button
              type="button"
              className="marketplace-modal-backdrop"
              aria-label="Close listing details"
              onClick={closeListing}
            />

            <section
              className="marketplace-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="marketplace-modal-title"
            >

              {/* Modal heading */}
              <div className="marketplace-modal__heading">

                <span className="marketplace-eyebrow">
                  {selectedListing.type === "service"
                    ? "SERVICE DETAILS"
                    : "PRODUCT DETAILS"}
                </span>

                <button
                  type="button"
                  onClick={closeListing}
                  aria-label="Close"
                >
                  <X size={20} />
                </button>

              </div>

              {/* Modal image */}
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

              {/* Modal content */}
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

                {/* Product variations */}
                {selectedListing.hasVariants &&
                  selectedListing.variants?.length > 0 && (
                    <div className="marketplace-modal__variants">

                      <label className="marketplace-variant-picker">
                        <strong>Choose an option</strong>

                        <select
                          value={selectedVariantId}
                          onChange={(event) => {
                            setSelectedVariantId(
                              event.target.value
                            );

                            setCartNotice("");
                          }}
                        >
                          <option value="">
                            Select an option
                          </option>

                          {selectedListing.variants.map(
                            (variant, index) => (
                              <option
                                key={variant.id || index}
                                value={variant.id || ""}
                                disabled={
                                  !variant.id ||
                                  Number(variant.quantity) < 1
                                }
                              >
                                {getVariantLabel(
                                  variant,
                                  index
                                )}

                                {" — "}

                                {Number(variant.quantity) > 0
                                  ? `${variant.quantity} available`
                                  : "Out of stock"}
                              </option>
                            )
                          )}
                        </select>

                      </label>

                      {selectedVariant && (
                        <p className="marketplace-variant-stock">
                          {selectedVariant.quantity} available
                        </p>
                      )}

                    </div>
                  )}

                {selectedListing.type === "product" &&
  !selectedListing.hasVariants && (
    <p className="marketplace-variant-stock">
      {Number(selectedListing.stockQuantity ?? 0) > 0
        ? `${selectedListing.stockQuantity} available`
        : "Out of stock"}
    </p>
  )}

                {/* Seller information */}
                <div className="marketplace-modal__seller">

                  <div className="marketplace-seller-logo marketplace-seller-logo--large">

                    {selectedListing.seller?.logoUrl ? (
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
                      {selectedListing.seller?.name ||
                        "Uplinka business"}

                      {selectedListing.seller?.verified && (
                        <BadgeCheck size={15} />
                      )}
                    </strong>

                    {getSellerLocation(
                      selectedListing.seller
                    ) && (
                      <small>
                        <MapPin size={13} />

                        {getSellerLocation(
                          selectedListing.seller
                        )}
                      </small>
                    )}
                  </div>

                </div>

                {/* Modal actions */}
                <div className="marketplace-modal__actions">

                  {/* Add to cart */}
                  {selectedListing.priceMode === "fixed" && (
                    <button
                      type="button"
                      className="marketplace-contact-button"
                      onClick={handleAddToCart}
                      disabled={!canAddToCart}
                    >
                      <ShoppingCart size={17} />

                      {canAddToCart
                        ? "Add to cart"
                        : "Select an available option"}
                    </button>
                  )}

                  {/* Cart feedback */}
                  {cartNotice && (
                    <p
                      className="marketplace-cart-notice"
                      role="status"
                    >
                      {cartNotice}
                    </p>
                  )}

                  {/* WhatsApp */}
                  {getWhatsAppNumber(
                    selectedListing.seller?.whatsappNumber ||
                      selectedListing.seller?.phone
                  ) && (
                    <a
                      className="marketplace-contact-button"
                      href={`https://wa.me/${getWhatsAppNumber(
                        selectedListing.seller?.whatsappNumber ||
                          selectedListing.seller?.phone
                      )}?text=${encodeURIComponent(
                        `Hello ${selectedListing.seller?.name || "there"}, I'm interested in ${selectedListing.name}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle size={17} />

                      Contact seller on WhatsApp

                      <ArrowUpRight size={16} />
                    </a>
                  )}

                  {/* Business storefront */}
                  {selectedListing.seller?.storeSlug && (
                    <Link
                      className="marketplace-store-button"
                      to={`/store/${encodeURIComponent(
                        selectedListing.seller.storeSlug
                      )}`}
                      onClick={closeListing}
                    >
                      <Store size={17} />

                      Visit business storefront
                    </Link>
                  )}

                  {/* View cart */}
                  <Link
                    to="/cart"
                    className="marketplace-store-button"
                    onClick={closeListing}
                  >
                    <ShoppingCart size={17} />

                    View shopping cart

                    {cartCount > 0 && ` (${cartCount})`}
                  </Link>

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
