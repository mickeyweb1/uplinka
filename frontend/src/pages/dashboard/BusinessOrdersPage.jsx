import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock3,
  MapPin,
  Package,
  RefreshCw,
  Search,
  Truck,
} from "lucide-react";
import IndividualOrdersPage from "./IndividualOrdersPage.jsx";

import { apiRequest } from "../../services/api.js";
import "../../styles/business-orders.css";

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2,
});

const statuses = [
  "awaiting_seller_confirmation",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];

const statusLabels = {
  awaiting_seller_confirmation: "Awaiting confirmation",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
};

const nextStatus = {
  awaiting_seller_confirmation: "confirmed",
  confirmed: "processing",
  processing: "shipped",
  shipped: "delivered",
};

const statusIcons = {
  awaiting_seller_confirmation: Clock3,
  confirmed: CheckCircle2,
  processing: Package,
  shipped: Truck,
  delivered: CheckCircle2,
};

function formatDate(date) {
  if (!date) return "Date unavailable";

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

function BusinessOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeSection, setActiveSection] = useState("received");

const isPurchases = activeSection === "purchases";
  const [updatingId, setUpdatingId] = useState(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [expandedId, setExpandedId] = useState(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadOrders(isRefresh = false) {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const result = await apiRequest("/api/orders/business");

      if (!result.success) {
        throw new Error(result.message || "Unable to load orders.");
      }

      setOrders(Array.isArray(result.orders) ? result.orders : []);
    } catch (err) {
      setError(err.message || "Unable to load business orders.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        filter === "all" || order.status === filter;

      const matchesSearch =
        !query ||
        [
          order.orderNumber,
          order.buyerName,
          order.buyerEmail,
          ...(order.items || []).map((item) => item.productName),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [orders, search, filter]);

  async function advanceOrder(order) {
    const targetStatus = nextStatus[order.status];

    if (!targetStatus || updatingId) return;

    try {
      setUpdatingId(order.id);
      setError("");
      setNotice("");

      const result = await apiRequest(
        `/api/orders/business/${order.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: targetStatus }),
        }
      );

      if (!result.success || !result.order) {
        throw new Error(result.message || "Unable to update order.");
      }

      setOrders((current) =>
        current.map((item) =>
          item.id === order.id ? result.order : item
        )
      );

      setNotice(`Order ${order.orderNumber} updated successfully.`);
    } catch (err) {
      setError(err.message || "Unable to update this order.");
    } finally {
      setUpdatingId(null);
    }
  }

  const awaitingCount = orders.filter(
    (order) => order.status === "awaiting_seller_confirmation"
  ).length;

if (loading && !isPurchases) {
    return (
      <section className="business-orders">
        <div className="business-orders__loading">
          <RefreshCw className="is-spinning" size={24} />
          <p>Loading your orders...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="business-orders">
      <header className="business-orders__header">
        <div>
          <p className="dashboard-eyebrow">BUSINESS WORKSPACE</p>
          <h2>Orders</h2>
         <p>
  {isPurchases
    ? "View purchases made using this business account."
    : "Manage orders customers place with your business."}
</p>
        </div>

        {!isPurchases && (
        <button
          type="button"
          className="business-orders__refresh"
          onClick={() => loadOrders(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "is-spinning" : ""}
          />
          Refresh
        </button>
      )}
      </header>

      <div
  className="business-orders__tabs"
  role="tablist"
  aria-label="Order sections"
>
  <button
    type="button"
    role="tab"
    aria-selected={activeSection === "received"}
    className={
      activeSection === "received" ? "is-active" : ""
    }
    onClick={() => setActiveSection("received")}
  >
    Orders received
  </button>

  <button
    type="button"
    role="tab"
    aria-selected={activeSection === "purchases"}
    className={
      activeSection === "purchases" ? "is-active" : ""
    }
    onClick={() => setActiveSection("purchases")}
  >
    My purchases
  </button>
</div>

      {isPurchases ? (
  <IndividualOrdersPage embedded />
) : (
  <>

      <div className="business-orders__stats">
        <article>
          <span>Total paid orders</span>
          <strong>{orders.length}</strong>
        </article>

        <article>
          <span>Awaiting confirmation</span>
          <strong>{awaitingCount}</strong>
        </article>

        <article>
          <span>Delivered</span>
          <strong>
            {orders.filter((order) => order.status === "delivered").length}
          </strong>
        </article>
      </div>

      {error && (
        <div className="business-orders__alert is-error">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {notice && (
        <div className="business-orders__alert is-success">
          <CheckCircle2 size={17} />
          {notice}
        </div>
      )}

      <div className="business-orders__toolbar">
        <div className="business-orders__search">
          <Search size={17} />
          <input
            type="search"
            placeholder="Search order, customer or product..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="all">All orders</option>

          {statuses.map((status) => (
            <option key={status} value={status}>
              {statusLabels[status]}
            </option>
          ))}
        </select>
      </div>

      <div className="business-orders__list">
        {filteredOrders.length === 0 ? (
          <div className="business-orders__empty">
            <Package size={30} />
            <h3>No orders found</h3>
            <p>
              {orders.length === 0
                ? "Paid customer orders will appear here."
                : "Try changing your search or status filter."}
            </p>
          </div>
          </>
)}
        ) : (
          filteredOrders.map((order) => {
            const StatusIcon =
              statusIcons[order.status] || Clock3;

            const targetStatus = nextStatus[order.status];
            const isExpanded = expandedId === order.id;

            return (
              <article
                className="business-order-card"
                key={order.id}
              >
                <div className="business-order-card__top">
                  <div>
                    <strong>{order.orderNumber}</strong>
                    <span>{formatDate(order.createdAt)}</span>
                  </div>

                  <span
                    className={`business-order-status status-${order.status}`}
                  >
                    <StatusIcon size={14} />
                    {statusLabels[order.status] || order.status}
                  </span>
                </div>

                <div className="business-order-card__customer">
                  <div>
                    <strong>{order.buyerName}</strong>
                    <span>{order.buyerEmail}</span>

                    {order.delivery?.phone && (
  <a
    className="business-order-contact"
    href={`tel:${order.delivery.phone}`}
  >
    Recipient: {order.delivery.phone}
  </a>
)}

{order.delivery?.contactPhone && (
  <a
    className="business-order-contact"
    href={`tel:${order.delivery.contactPhone}`}
  >
    Customer contact: {order.delivery.contactPhone}
  </a>
)}
                  </div>

                  <strong className="business-order-card__total">
                    {naira.format(order.totalKobo / 100)}
                  </strong>
                </div>

                <div className="business-order-card__items">
                  {(order.items || []).map((item, index) => (
                    <div
                      className="business-order-item"
                      key={`${order.id}-${index}`}
                    >
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.productName}
                        />
                      ) : (
                        <div className="business-order-item__placeholder">
                          <Package size={18} />
                        </div>
                      )}

                      <div>
                        <strong>{item.productName}</strong>
                        {item.variantLabel && (
                          <span>{item.variantLabel}</span>
                        )}
                        <small>
                          Quantity: {item.quantity}
                        </small>
                      </div>

                      <strong>
                        {naira.format(item.lineTotalKobo / 100)}
                      </strong>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="business-order-card__details-toggle"
                  onClick={() =>
                    setExpandedId(isExpanded ? null : order.id)
                  }
                >
                  Delivery details
                  <ChevronDown
                    size={16}
                    className={isExpanded ? "is-open" : ""}
                  />
                </button>

                {isExpanded && (
                  <div className="business-order-card__delivery">
                    <p>
                      <MapPin size={16} />
                      <span>
                        {order.delivery?.address},{" "}
                        {order.delivery?.city},{" "}
                        {order.delivery?.state}
                      </span>
                    </p>

                    <p>
                      <span className="delivery-label">Recipient:</span>
                      {order.delivery?.recipientName}
                    </p>

                    <p>
  <span className="delivery-label">Recipient phone:</span>
  {order.delivery?.phone}
</p>

{order.delivery?.contactPhone && (
  <p>
    <span className="delivery-label">Customer contact:</span>
    {order.delivery.contactPhone}
  </p>
)}

                    {order.delivery?.note && (
                      <p>
                        <span className="delivery-label">Note:</span>
                        {order.delivery.note}
                      </p>
                    )}
                  </div>
                )}

                <footer className="business-order-card__footer">
                  <span>
                    Payment: <strong>Paid</strong>
                  </span>

                  {targetStatus ? (
                    <button
                      type="button"
                      className="business-order-card__action"
                      disabled={updatingId === order.id}
                      onClick={() => advanceOrder(order)}
                    >
                      {updatingId === order.id
                        ? "Updating..."
                        : `Move to ${statusLabels[targetStatus]}`}
                    </button>
                  ) : (
                    <span className="business-order-card__completed">
                      <CheckCircle2 size={16} />
                      Order completed
                    </span>
                  )}
                </footer>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}

export default BusinessOrdersPage;
