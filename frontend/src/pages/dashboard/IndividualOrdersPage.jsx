import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Package,
  RefreshCw,
  Truck,
  PhoneCall
} from "lucide-react";

import { apiRequest } from "../../services/api.js";
import "../../styles/individual-orders.css";

const money = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2,
});

const stages = [
  ["awaiting_seller_confirmation", "Awaiting seller confirmation"],
  ["confirmed", "Confirmed"],
  ["processing", "Processing"],
  ["shipped", "Shipped"],
  ["delivered", "Delivered"],
];

const stageIcons = [Clock3, CheckCircle2, Package, Truck, CheckCircle2];

function formatDate(value) {
  if (!value) return "Date unavailable";

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function IndividualOrdersPage({ embedded = false }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  async function loadOrders(refresh = false) {
    try {
      refresh ? setRefreshing(true) : setLoading(true);
      setError("");

      const result = await apiRequest("/api/orders/my");

      if (!result.success) {
        throw new Error(result.message || "Unable to load your orders.");
      }

      setOrders(Array.isArray(result.orders) ? result.orders : []);
    } catch (err) {
      setError(err.message || "Unable to load your orders.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  if (loading) {
    return (
      <section className="individual-orders__loading">
        <RefreshCw className="is-spinning" size={24} />
        <p>Loading your orders...</p>
      </section>
    );
  }

  return (
    <section className="individual-orders">
      <header className="individual-orders__header">
        <div>
         <p className="dashboard-eyebrow">
  {embedded ? "BUSINESS WORKSPACE" : "PERSONAL WORKSPACE"}
</p>

<h2>{embedded ? "My purchases" : "My Orders"}</h2>

<p>
  {embedded
    ? "View purchases made across your Personal and Business workspaces."
    : "View your purchases and track their progress."}
</p>
        </div>

        <button
          type="button"
          onClick={() => loadOrders(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "is-spinning" : ""}
          />
          Refresh
        </button>
      </header>

      {error && (
        <div className="individual-orders__error">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {!error && orders.length === 0 && (
        <div className="individual-orders__empty">
          <Package size={34} />
          <h3>No orders yet</h3>
          <p>Your paid marketplace purchases will appear here.</p>
        </div>
      )}

      <div className="individual-orders__list">
        {orders.map((order) => {
          const currentStage = stages.findIndex(
            ([key]) => key === order.status
          );

          return (
            <article className="individual-order-card" key={order.id}>
              <div className="individual-order-card__top">
                <div>
                  <strong>{order.orderNumber}</strong>
                  <span>{formatDate(order.createdAt)}</span>
                </div>

                <span className="individual-order-card__paid">
                  <CheckCircle2 size={14} />
                  Payment confirmed
                </span>
              </div>

<div className="individual-order-card__seller">
  <div className="individual-order-card__seller-info">
    <span>Sold by</span>
    <strong>{order.sellerName}</strong>
  </div>

  {order.sellerContactPhone ? (
    <div className="individual-order-card__seller-contact-card">
      <div>
        <span>Seller's business phone</span>
        <strong>{order.sellerContactPhone}</strong>
      </div>

      <a
        href={`tel:${order.sellerContactPhone}`}
        aria-label={`Call ${order.sellerName}`}
      >
        <PhoneCall size={17} />
        Call seller
      </a>
    </div>
  ) : (
    <p className="individual-order-card__no-contact">
      This seller has not added a business contact number.
    </p>
  )}
</div>

              <div className="individual-order-card__items">
                {(order.items || []).map((item, index) => (
                  <div className="individual-order-item" key={`${order.id}-${index}`}>
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.productName} />
                    ) : (
                      <div className="individual-order-item__placeholder">
                        <Package size={18} />
                      </div>
                    )}

                    <div>
                      <strong>{item.productName}</strong>
                      {item.variantLabel && <span>{item.variantLabel}</span>}
                      <small>Quantity: {item.quantity}</small>
                    </div>

                    <strong>
                      {money.format(item.lineTotalKobo / 100)}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="individual-order-card__total">
                <span>Order total</span>
                <strong>{money.format(order.totalKobo / 100)}</strong>
              </div>

              <div className="individual-order-card__tracking">
                <h3>Order progress</h3>

                {currentStage === -1 ? (
                  <p>Current status: {order.status}</p>
                ) : (
                  <div className="individual-order-timeline">
                    {stages.map(([key, label], index) => {
                      const Icon = stageIcons[index];
                      const complete = index <= currentStage;

                      return (
                        <div
                          className={`individual-order-stage ${
                            complete ? "is-complete" : ""
                          }`}
                          key={key}
                        >
                          <span className="individual-order-stage__icon">
                            <Icon size={15} />
                          </span>
                          <span>{label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            <div className="individual-order-card__delivery">
  <strong>Delivery information</strong>

  <p>
    Recipient: {order.delivery?.recipientName}
  </p>

  <p>
    Delivery phone: {order.delivery?.phone}
  </p>

  {order.delivery?.contactPhone && (
    <p>
      Your contact number: {order.delivery.contactPhone}
    </p>
  )}

  <p>
    Address: {order.delivery?.address}, {order.delivery?.city},{" "}
    {order.delivery?.state}
  </p>

  {order.delivery?.note && (
    <p>Note: {order.delivery.note}</p>
  )}
</div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default IndividualOrdersPage;
