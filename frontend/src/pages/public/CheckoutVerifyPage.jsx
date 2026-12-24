import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import PublicLayout from "../../layouts/PublicLayout.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { apiRequest } from "../../services/api.js";

import "../../styles/cart.css";

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2,
});

function CheckoutVerifyPage() {
  const [searchParams] = useSearchParams();
  const reference =
    searchParams.get("reference") ||
    searchParams.get("trxref") ||
    "";

  const { clearCart } = useCart();

  const [retryKey, setRetryKey] = useState(0);
  const [state, setState] = useState("checking");
  const [message, setMessage] = useState("");
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    let cancelled = false;

    async function verify() {
      if (!reference) {
        setState("failed");
        setMessage("No payment reference was supplied.");
        return;
      }

      setState("checking");
      setMessage("");

      try {
        const result = await apiRequest("/api/orders/verify", {
          method: "POST",
          body: JSON.stringify({ reference }),
        });

        if (cancelled) return;

        if (result.success) {
          setOrders(
            Array.isArray(result.orders) ? result.orders : []
          );
          setState("success");
          clearCart();
          return;
        }

        if (
          ["pending", "ongoing", "processing"].includes(
            result.paymentStatus
          )
        ) {
          setState("pending");
          setMessage(
            result.message || "Payment is still being processed."
          );
          return;
        }

        setState("failed");
        setMessage(
          result.message || "The payment was not completed."
        );
      } catch (error) {
        if (cancelled) return;

        setState("failed");
        setMessage(
          error.message || "Unable to verify your payment."
        );
      }
    }

    verify();

    return () => {
      cancelled = true;
    };
  }, [reference, retryKey, clearCart]);

  return (
    <PublicLayout>
      <div className="checkout-result-page">
        <section className="checkout-result-card">
          {state === "checking" && (
            <>
              <LoaderCircle
                size={38}
                className="checkout-result-icon is-spinning"
              />
              <h1>Verifying your payment</h1>
              <p>
                Please keep this page open while Uplinka confirms
                your transaction.
              </p>
            </>
          )}

          {state === "success" && (
            <>
              <CheckCircle2
                size={42}
                className="checkout-result-icon is-success"
              />
              <h1>Payment successful</h1>
              <p>
                Your payment has been verified. Your orders have been
                created and sent to the respective businesses.
              </p>

              <div className="checkout-result-orders">
                {orders.map((order) => (
                  <article key={order.id}>
                    <div>
                      <strong>{order.orderNumber}</strong>
                      <small>{order.sellerName}</small>
                    </div>
                    <strong>
                      {naira.format(order.totalKobo / 100)}
                    </strong>
                  </article>
                ))}
              </div>

              <Link
                to="/dashboard/individual"
                className="cart-primary-button"
              >
                Go to your dashboard
                <ArrowRight size={17} />
              </Link>
            </>
          )}

          {state === "pending" && (
            <>
              <AlertCircle
                size={42}
                className="checkout-result-icon"
              />
              <h1>Payment is still processing</h1>
              <p>{message}</p>

              <button
                type="button"
                className="cart-primary-button"
                onClick={() => setRetryKey((current) => current + 1)}
              >
                Check payment again
                <RefreshCw size={17} />
              </button>
            </>
          )}

          {state === "failed" && (
            <>
              <AlertCircle
                size={42}
                className="checkout-result-icon is-error"
              />
              <h1>Payment not confirmed</h1>
              <p>{message}</p>

              <Link to="/cart" className="cart-primary-button">
                Return to cart
                <ArrowRight size={17} />
              </Link>
            </>
          )}
        </section>
      </div>
    </PublicLayout>
  );
}

export default CheckoutVerifyPage;
