import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";

import {
  ArrowUpRight,
  BadgeCheck,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Search,
  ShoppingBag,
  Store,
  Tag,
} from "lucide-react";

import PublicLayout from "../../layouts/PublicLayout.jsx";
import { apiRequest } from "../../services/api.js";

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2,
});

function formatPrice(product) {
  if (
    product.priceMode === "quote" ||
    product.price === null ||
    product.price === undefined
  ) {
    return "Price on request";
  }

  const amount = Number(product.price);

  return Number.isFinite(amount)
    ? naira.format(amount)
    : "Price on request";
}

function getWhatsAppNumber(value) {
  let number = String(value || "").replace(/\D/g, "");

  if (number.startsWith("0")) {
    number = `234${number.slice(1)}`;
  }

  return number;
}

function StorefrontLoading() {
  return (
    <section className="storefront-page storefront-page--loading" aria-busy="true">
      <div className="storefront-hero storefront-hero--skeleton" />
      <div className="storefront-container">
        <div className="storefront-identity storefront-identity--skeleton">
          <div className="storefront-skeleton storefront-skeleton--logo" />
          <div className="storefront-skeleton-copy">
            <div className="storefront-skeleton storefront-skeleton--title" />
            <div className="storefront-skeleton storefront-skeleton--line" />
            <div className="storefront-skeleton storefront-skeleton--short" />
          </div>
        </div>
        <div className="storefront-skeleton-grid">
          {[1, 2, 3].map((item) => (
            <div className="storefront-skeleton-card" key={item}>
              <div className="storefront-skeleton storefront-skeleton--image" />
              <div className="storefront-skeleton-copy">
                <div className="storefront-skeleton storefront-skeleton--line" />
                <div className="storefront-skeleton storefront-skeleton--title" />
                <div className="storefront-skeleton storefront-skeleton--short" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function StorefrontPage() {
  const { storeSlug } = useParams();

  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");

  useEffect(() => {
    let cancelled = false;

    async function loadStore() {
      setLoading(true);
      setError("");
      setStore(null);
      setProducts([]);
      setSearchQuery("");
      setActiveCategory("all");

      try {
        const result = await apiRequest(
          `/api/stores/${encodeURIComponent(storeSlug)}`
        );

        if (!cancelled) {
          setStore(result.store || null);
          setProducts(Array.isArray(result.products) ? result.products : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load this storefront.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadStore();

    return () => {
      cancelled = true;
    };
  }, [storeSlug]);

  useEffect(() => {
    if (!store?.name) return undefined;

    const previousTitle = document.title;
    document.title = `${store.name} | Uplinka Storefront`;

    return () => {
      document.title = previousTitle;
    };
  }, [store?.name]);

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category).filter(Boolean))],
    [products]
  );

  const visibleProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "all" || product.category === activeCategory;

      const searchableValues = [
        product.name,
        product.description,
        product.category,
        product.type,
      ].filter((value) => typeof value === "string");

      const matchesSearch =
        !query || searchableValues.some((value) => value.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [products, searchQuery, activeCategory]);

  if (loading) {
    return (
      <PublicLayout>
        <StorefrontLoading />
      </PublicLayout>
    );
  }

  if (error || !store) {
    return (
      <PublicLayout>
        <section className="storefront-state">
          <div className="storefront-state__icon">
            <Store size={30} />
          </div>
          <p className="storefront-eyebrow">UPLINKA STOREFRONT</p>
          <h1>This storefront is unavailable</h1>
          <p>
            {error || "We couldn't find a business with this storefront address."}
          </p>
          <a href="/" className="storefront-button storefront-button--primary">
            Explore Uplinka
            <ArrowUpRight size={17} />
          </a>
        </section>
      </PublicLayout>
    );
  }

  const whatsappNumber = getWhatsAppNumber(
    store.whatsappNumber || store.phone
  );
  const location = [store.city, store.state].filter(Boolean).join(", ");
  const hasContactDetails = Boolean(
    whatsappNumber || store.phone || store.contactEmail || store.website || store.socialLink
  );

  const coverStyle = store.coverImageUrl
    ? {
        backgroundImage: `linear-gradient(100deg, rgba(12, 42, 30, .78), rgba(12, 42, 30, .12)), url("${store.coverImageUrl}")`,
      }
    : undefined;

  return (
    <PublicLayout>
      <div className="storefront-page">
        <section className="storefront-hero" style={coverStyle}>
          <div className="storefront-hero__texture" />
          <div className="storefront-container storefront-hero__inner">
            <span className="storefront-hero__label">
              <Store size={14} />
              OFFICIAL UPLINKA STOREFRONT
            </span>
            <div className="storefront-hero__bottom">
              <div>
                <p>A Uplinka business, ready to be discovered.</p>
                <h2>Explore what's on offer.</h2>
              </div>
              {store.verified && (
                <span className="storefront-verified storefront-verified--hero">
                  <BadgeCheck size={16} />
                  Verified business
                </span>
              )}
            </div>
          </div>
        </section>

        <div className="storefront-container storefront-main">
          <section className="storefront-identity" aria-label="Business information">
            <div className="storefront-identity__brand">
              <div className="storefront-logo">
                {store.logoUrl ? (
                  <img src={store.logoUrl} alt={`${store.name} logo`} />
                ) : (
                  <span>{store.name?.charAt(0)?.toUpperCase() || "S"}</span>
                )}
              </div>

              <div className="storefront-identity__copy">
                <div className="storefront-title-row">
                  <h1>{store.name}</h1>
                  {store.verified && (
                    <BadgeCheck
                      className="storefront-title-row__badge"
                      size={21}
                      aria-label="Verified business"
                    />
                  )}
                </div>

                {store.tagline && <p className="storefront-tagline">{store.tagline}</p>}

                <div className="storefront-meta">
                  {location && (
                    <span>
                      <MapPin size={15} />
                      {location}
                    </span>
                  )}
                  {store.industry && (
                    <span>
                      <Tag size={14} />
                      {store.industry}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="storefront-identity__actions">
              {whatsappNumber && (
                <a
                  className="storefront-button storefront-button--primary"
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={17} />
                  Chat on WhatsApp
                  <ArrowUpRight size={15} />
                </a>
              )}
              {store.phone && (
                <a
                  className="storefront-icon-button"
                  href={`tel:${store.phone}`}
                  aria-label="Call business"
                  title="Call business"
                >
                  <Phone size={18} />
                </a>
              )}
            </div>
          </section>

          {(store.description || hasContactDetails) && (
            <section className="storefront-details">
              {store.description && (
                <article className="storefront-about">
                  <div className="storefront-section-kicker">GET TO KNOW US</div>
                  <h2>A little about {store.name}</h2>
                  <p>{store.description}</p>
                </article>
              )}

              {hasContactDetails && (
                <aside className="storefront-contact-card">
                  <div className="storefront-contact-card__heading">
                    <span className="storefront-contact-card__icon">
                      <MessageCircle size={18} />
                    </span>
                    <div>
                      <strong>Need help or have a question?</strong>
                      <p>Reach out to the business directly.</p>
                    </div>
                  </div>

                  <div className="storefront-contact-links">
                    {whatsappNumber && (
                      <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noopener noreferrer">
                        <MessageCircle size={15} />
                        WhatsApp
                        <ArrowUpRight size={14} />
                      </a>
                    )}
                    {store.contactEmail && (
                      <a href={`mailto:${store.contactEmail}`}>
                        <Mail size={15} />
                        Email
                        <ArrowUpRight size={14} />
                      </a>
                    )}
                    {store.website && (
                      <a href={store.website} target="_blank" rel="noopener noreferrer">
                        <Globe size={15} />
                        Website
                        <ArrowUpRight size={14} />
                      </a>
                    )}
                    {store.socialLink && (
                      <a href={store.socialLink} target="_blank" rel="noopener noreferrer">
                        <ArrowUpRight size={15} />
                        Social page
                        <ArrowUpRight size={14} />
                      </a>
                    )}
                    {store.phone && (
                      <a href={`tel:${store.phone}`}>
                        <Phone size={15} />
                        {store.phone}
                        <ArrowUpRight size={14} />
                      </a>
                    )}
                  </div>
                </aside>
              )}
            </section>
          )}

          <section className="storefront-catalogue" aria-labelledby="storefront-catalogue-title">
            <div className="storefront-catalogue__heading">
              <div>
                <p className="storefront-eyebrow">MADE AVAILABLE BY {store.name.toUpperCase()}</p>
                <h2 id="storefront-catalogue-title">Explore the catalogue</h2>
                <p>Browse products and services from this business.</p>
              </div>
              <div className="storefront-listing-count">
                <ShoppingBag size={17} />
                <span>{products.length} {products.length === 1 ? "listing" : "listings"}</span>
              </div>
            </div>

            {products.length > 0 && (
              <div className="storefront-toolbar">
                <label className="storefront-search">
                  <Search size={18} />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search products and services..."
                    aria-label="Search this storefront"
                  />
                </label>

                {categories.length > 0 && (
                  <div className="storefront-categories" aria-label="Filter by category">
                    <button
                      type="button"
                      className={activeCategory === "all" ? "is-active" : ""}
                      onClick={() => setActiveCategory("all")}
                    >
                      All listings
                    </button>
                    {categories.map((category) => (
                      <button
                        type="button"
                        key={category}
                        className={activeCategory === category ? "is-active" : ""}
                        onClick={() => setActiveCategory(category)}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {products.length === 0 ? (
              <div className="storefront-empty">
                <span className="storefront-empty__icon">
                  <Package size={27} />
                </span>
                <h3>Something good is on the way</h3>
                <p>{store.name} hasn't published any products or services yet. Check back soon.</p>
              </div>
            ) : visibleProducts.length === 0 ? (
              <div className="storefront-empty storefront-empty--compact">
                <span className="storefront-empty__icon">
                  <Search size={25} />
                </span>
                <h3>No matching listings</h3>
                <p>Try another search term or choose a different category.</p>
                <button
                  type="button"
                  className="storefront-reset-button"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveCategory("all");
                  }}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="storefront-product-grid">
                {visibleProducts.map((product) => (
                  <article className="storefront-product-card" key={product.id}>
                    <div className="storefront-product-image">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          loading="lazy"
                        />
                      ) : (
                        <div className="storefront-product-placeholder">
                          <Package size={32} />
                          <span>Image coming soon</span>
                        </div>
                      )}

                      <span className="storefront-product-type">
                        {product.type === "service" ? "Service" : "Product"}
                      </span>
                    </div>

                    <div className="storefront-product-content">
                      <div className="storefront-product-category">
                        {product.category}
                      </div>
                      <h3>{product.name}</h3>
                      <p>{product.description}</p>

                      <div className="storefront-product-bottom">
                        <strong>{formatPrice(product)}</strong>
                        {product.hasVariants && product.variants?.length > 0 && (
                          <span>{product.variants.length} options</span>
                        )}
                      </div>

                      {whatsappNumber && (
                        <a
                          className="storefront-product-contact"
                          href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                            `Hello ${store.name}, I'm interested in ${product.name}.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle size={16} />
                          Enquire about this {product.type === "service" ? "service" : "product"}
                          <ArrowUpRight size={15} />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <footer className="storefront-bottom-note">
            <span className="storefront-bottom-note__brand">
              <Store size={15} />
              Uplinka
            </span>
            <span>Discover. Connect. Grow.</span>
          </footer>
        </div>
      </div>
    </PublicLayout>
  );
}

export default StorefrontPage;
