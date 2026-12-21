import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import {
  BadgeCheck,
  MapPin,
  MessageCircle,
  Package,
  Globe,
  Phone,
} from "lucide-react";

import PublicLayout from "../../layouts/PublicLayout.jsx";
import { apiRequest } from "../../services/api.js";

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2,
});

function formatPrice(product) {
  if (product.priceMode === "quote") {
    return "Price on request";
  }

  return naira.format(Number(product.price));
}

function getWhatsAppNumber(value) {
  let number = String(value || "").replace(/\D/g, "");

  if (number.startsWith("0")) {
    number = `234${number.slice(1)}`;
  }

  return number;
}

function StorefrontPage() {
  const { storeSlug } = useParams();

  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadStore() {
      setLoading(true);
      setError("");

      try {
        const result = await apiRequest(
          `/api/stores/${encodeURIComponent(storeSlug)}`
        );

        if (!cancelled) {
          setStore(result.store);
          setProducts(result.products || []);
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

  if (loading) {
    return (
      <PublicLayout>
        <section className="storefront-message">
          <p>Loading storefront...</p>
        </section>
      </PublicLayout>
    );
  }

  if (error || !store) {
    return (
      <PublicLayout>
        <section className="storefront-message">
          <h1>Storefront unavailable</h1>
          <p>{error || "This business storefront could not be found."}</p>
        </section>
      </PublicLayout>
    );
  }

  const whatsappNumber = getWhatsAppNumber(
    store.whatsappNumber || store.phone
  );

  return (
    <PublicLayout>
      <section className="storefront-page">

        {/* COVER */}
        <div
          className="storefront-cover"
          style={
            store.coverImageUrl
              ? {
                  backgroundImage: `url("${store.coverImageUrl}")`,
                }
              : {}
          }
        />

        {/* BUSINESS INFORMATION */}
        <div className="storefront-container">

          <div className="storefront-profile">

            <div className="storefront-logo">
              {store.logoUrl ? (
                <img src={store.logoUrl} alt={store.name} />
              ) : (
                <span>{store.name.charAt(0).toUpperCase()}</span>
              )}
            </div>

            <div className="storefront-business-info">

              <div className="storefront-business-name">
                <h1>{store.name}</h1>

                {store.verified && (
                  <BadgeCheck
                    size={22}
                    aria-label="Verified business"
                  />
                )}
              </div>

              {store.tagline && (
                <p>{store.tagline}</p>
              )}

              <div className="storefront-meta">

                {(store.city || store.state) && (
                  <span>
                    <MapPin size={15} />
                    {[store.city, store.state]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                )}

                {store.industry && (
                  <span>{store.industry}</span>
                )}

              </div>
            </div>
          </div>

          {/* ABOUT */}
          {store.description && (
            <section className="storefront-about">
              <h2>About this business</h2>
              <p>{store.description}</p>
            </section>
          )}

          {/* CONTACT */}
          <div className="storefront-contact">

            {whatsappNumber && (
              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={17} />
                WhatsApp
              </a>
            )}

            {store.phone && (
              <a href={`tel:${store.phone}`}>
                <Phone size={17} />
                Call business
              </a>
            )}

            {store.website && (
              <a
                href={store.website}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Globe size={17} />
                Website
              </a>
            )}

          </div>

          {/* PRODUCTS */}
          <section className="storefront-products">

            <div className="storefront-section-heading">
              <div>
                <p className="dashboard-eyebrow">
                  BUSINESS CATALOGUE
                </p>

                <h2>Products & Services</h2>

                <p>
                  Explore what {store.name} has to offer.
                </p>
              </div>

              <span>{products.length} listings</span>
            </div>

            {products.length === 0 ? (
              <div className="storefront-empty">
                <Package size={32} />
                <h3>No published listings yet</h3>
                <p>This business has not published any products or services.</p>
              </div>
            ) : (
              <div className="storefront-product-grid">

                {products.map((product) => (
                  <article
                    className="storefront-product-card"
                    key={product.id}
                  >

                    <div className="storefront-product-image">

                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          loading="lazy"
                        />
                      ) : (
                        <Package size={32} />
                      )}

                    </div>

                    <div className="storefront-product-content">

                      <span className="storefront-product-category">
                        {product.category}
                      </span>

                      <h3>{product.name}</h3>

                      <p>{product.description}</p>

                      <strong>
                        {formatPrice(product)}
                      </strong>

                      {product.hasVariants && (
                        <small>
                          {product.variants.length} available options
                        </small>
                      )}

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
                          Enquire on WhatsApp
                        </a>
                      )}

                    </div>
                  </article>
                ))}

              </div>
            )}

          </section>
        </div>
      </section>
    </PublicLayout>
  );
}

export default StorefrontPage;