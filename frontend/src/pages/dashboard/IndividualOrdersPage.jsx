import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Package,
  RefreshCw,
  Truck,
  PhoneCall,
  Ban,
  RotateCcw,
  Send,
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

const stageIcons = [
  Clock3,
  CheckCircle2,
  Package,
  Truck,
  CheckCircle2,
];

const refundLabels = {
  not_requested: "No refund requested",
  initiating: "Starting refund",
  pending: "Refund pending",
  processing: "Refund processing",
  needs_attention: "Refund needs attention",
  processed: "Refund completed",
  failed: "Refund failed",
};

function formatDate(value) {
  if (!value) return "Date unavailable";

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function canRequestCancellation(order) {
  const unavailableStatuses = [
    "shipped",
    "delivered",
    "cancelled",
    "cancellation_pending_refund",
  ];

  const activeRefundStatuses = [
    "initiating",
    "pending",
    "processing",
    "needs_attention",
    "processed",
  ];

  return (
    order.paymentStatus === "paid" &&
    ["none", "rejected"].includes(
      order.cancellationStatus
    ) &&
    !unavailableStatuses.includes(order.status) &&
    !activeRefundStatuses.includes(order.refundStatus)
  );
}

function getPaymentLabel(order) {
  if (order.paymentStatus === "refunded") {
    return "Refunded";
  }

  if (order.paymentStatus === "refund_pending") {
    return "Refund in progress";
  }

  return "Payment confirmed";
}

function IndividualOrdersPage({ embedded = false }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [cancellationOrderId, setCancellationOrderId] =
    useState(null);

  const [cancellationReason, setCancellationReason] =
    useState("");

  const [cancellingId, setCancellingId] = useState(null);

  async function loadOrders(refresh = false) {
    try {
      refresh ? setRefreshing(true) : setLoading(true);
      setError("");

      const result = await apiRequest("/api/orders/my");

      if (!result.success) {
        throw new Error(
          result.message || "Unable to load your orders."
        );
      }

      setOrders(
        Array.isArray(result.orders) ? result.orders : []
      );
    } catch (err) {
      setError(
        err.message || "Unable to load your orders."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function submitCancellation(order) {
    const reason = cancellationReason.trim();

    if (!reason) {
      setError("Please enter a reason for cancelling this order.");
      return;
    }

    try {
      setCancellingId(order.id);
      setError("");
      setNotice("");

      const result = await apiRequest(
        `/api/orders/my/${order.id}/cancel`,
        {
          method: "POST",
          body: JSON.stringify({ reason }),
        }
      );

      if (!result.success) {
        throw new Error(
          result.message || "Unable to request cancellation."
        );
      }

      setNotice(
        result.message ||
          "Your cancellation request has been submitted."
      );

      setCancellationOrderId(null);
      setCancellationReason("");

      await loadOrders(true);
    } catch (err) {
      setError(
        err.message || "Unable to request cancellation."
      );
    } finally {
      setCancellingId(null);
    }
  }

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
            {embedded
              ? "BUSINESS WORKSPACE"
              : "PERSONAL WORKSPACE"}
          </p>

          <h2>
            {embedded ? "My purchases" : "My Orders"}
          </h2>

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

      {notice && (
        <div className="individual-orders__notice">
          <CheckCircle2 size={17} />
          {notice}
        </div>
      )}

      {!error && orders.length === 0 && (
        <div className="individual-orders__empty">
          <Package size={34} />
          <h3>No orders yet</h3>
          <p>
            Your paid marketplace purchases will appear here.
          </p>
        </div>
      )}

      <div className="individual-orders__list">
        {orders.map((order) => {
          const currentStage = stages.findIndex(
            ([key]) => key === order.status
          );

          const showCancellationForm =
            cancellationOrderId === order.id;

          const canCancel = canRequestCancellation(order);

          const isCancellationRequested =
            order.cancellationStatus === "requested";

          const isCancellationApproved =
            order.cancellationStatus === "approved";

          const isCancelled =
            order.cancellationStatus === "cancelled" ||
            order.status === "cancelled";

          const hasRefund =
            order.refundStatus &&
            order.refundStatus !== "not_requested";

          return (
            <article
              className="individual-order-card"
              key={order.id}
            >
              <div className="individual-order-card__top">
                <div>
                  <strong>{order.orderNumber}</strong>
                  <span>{formatDate(order.createdAt)}</span>
                </div>

                <span
                  className={`individual-order-card__paid ${
                    order.paymentStatus === "refunded"
                      ? "is-refunded"
                      : order.paymentStatus === "refund_pending"
                      ? "is-pending"
                      : ""
                  }`}
                >
                  {order.paymentStatus === "refunded" ? (
                    <RotateCcw size={14} />
                  ) : (
                    <CheckCircle2 size={14} />
                  )}

                  {getPaymentLabel(order)}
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
                      <strong>
                        {order.sellerContactPhone}
                      </strong>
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
                  <div
                    className="individual-order-item"
                    key={`${order.id}-${index}`}
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                      />
                    ) : (
                      <div className="individual-order-item__placeholder">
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
                      {money.format(
                        item.lineTotalKobo / 100
                      )}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="individual-order-card__total">
                <span>Order total</span>
                <strong>
                  {money.format(order.totalKobo / 100)}
                </strong>
              </div>

              <div className="individual-order-card__tracking">
                <h3>Order progress</h3>

                {currentStage === -1 ? (
                  <p>
                    Current status:{" "}
                    {order.status === "cancellation_pending_refund"
                      ? "Cancellation approved — awaiting refund"
                      : order.status}
                  </p>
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

              {(isCancellationRequested ||
                isCancellationApproved ||
                isCancelled ||
                order.cancellationStatus === "rejected" ||
                hasRefund) && (
                <div className="individual-order-cancellation">
                  <div className="individual-order-cancellation__heading">
                    <RotateCcw size={17} />
                    <strong>Cancellation & refund</strong>
                  </div>

                  {isCancellationRequested && (
                    <p className="is-pending">
                      Your cancellation request has been sent.
                      Waiting for the seller to review it.
                    </p>
                  )}

                  {isCancellationApproved && (
                    <p className="is-pending">
                      The seller approved your cancellation.
                      Your refund is being processed.
                    </p>
                  )}

                  {isCancelled && (
                    <p className="is-success">
                      This order has been cancelled.
                    </p>
                  )}

                  {order.cancellationStatus === "rejected" && (
                    <p className="is-error">
                      The seller rejected your cancellation request.
                    </p>
                  )}

                  {order.cancellationReviewNote && (
                    <p>
                      Seller's note:{" "}
                      {order.cancellationReviewNote}
                    </p>
                  )}

                  {hasRefund && (
                    <div className="individual-order-refund">
                      <span>
                        {refundLabels[order.refundStatus] ||
                          order.refundStatus}
                      </span>

                      {order.refundAmountKobo > 0 && (
                        <strong>
                          {money.format(
                            order.refundAmountKobo / 100
                          )}
                        </strong>
                      )}
                    </div>
                  )}

                  {order.refundFailureReason && (
                    <p className="is-error">
                      Refund information:{" "}
                      {order.refundFailureReason}
                    </p>
                  )}

                  {order.refundStatus === "processed" && (
                    <p className="is-success">
                      Paystack has confirmed the refund. Your bank
                      may take additional time to reflect it.
                    </p>
                  )}
                </div>
              )}

              {canCancel && !showCancellationForm && (
                <button
                  type="button"
                  className="individual-order-cancel-button"
                  onClick={() => {
                    setCancellationOrderId(order.id);
                    setCancellationReason("");
                    setError("");
                  }}
                >
                  <Ban size={16} />
                  Request cancellation
                </button>
              )}

              {showCancellationForm && (
                <div className="individual-order-cancel-form">
                  <h3>Request order cancellation</h3>

                  <p>
                    Explain why you want to cancel this order.
                    The seller will review your request.
                  </p>

                  <textarea
                    value={cancellationReason}
                    onChange={(event) =>
                      setCancellationReason(event.target.value)
                    }
                    placeholder="Enter your cancellation reason..."
                    maxLength={300}
                    rows={4}
                  />

                  <small>
                    {cancellationReason.length}/300 characters
                  </small>

                  <div className="individual-order-cancel-form__actions">
                    <button
                      type="button"
                      className="is-secondary"
                      onClick={() => {
                        setCancellationOrderId(null);
                        setCancellationReason("");
                      }}
                      disabled={cancellingId === order.id}
                    >
                      Go back
                    </button>

                    <button
                      type="button"
                      className="is-primary"
                      onClick={() => submitCancellation(order)}
                      disabled={cancellingId === order.id}
                    >
                      <Send size={15} />

                      {cancellingId === order.id
                        ? "Sending..."
                        : "Submit request"}
                    </button>
                  </div>
                </div>
              )}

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
                    Your contact number:{" "}
                    {order.delivery.contactPhone}
                  </p>
                )}

                <p>
                  Address: {order.delivery?.address},{" "}
                  {order.delivery?.city},{" "}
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
