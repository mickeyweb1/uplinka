import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";

import PublicLayout from "../../layouts/PublicLayout.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { apiRequest } from "../../services/api.js";

import "../../styles/cart.css";

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2,
});

function CartPage() {
  const {
  user,
  status,
  activeWorkspace,
  workspaces,
  switchWorkspace,
} = useAuth();

const personalWorkspace =
  workspaces.find((workspace) => workspace.type === "personal") || null;

  const {
    items,
    cartCount,
    subtotalKobo,
    removeItem,
    updateQuantity,
  } = useCart();

const [delivery, setDelivery] = useState({
  recipientName: user?.name || "",
  phone: "",
  contactPhone: "",
  address: "",
  city: "",
  state: "",
  note: "",
});

  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [isSwitchingWorkspace, setIsSwitchingWorkspace] = useState(false);
  const [error, setError] = useState("");

  function updateDelivery(event) {
    const { name, value } = event.target;

    setDelivery((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSwitchToPersonal() {
  if (!personalWorkspace) {
    setError("No Personal workspace is available on this account.");
    return;
  }

  setIsSwitchingWorkspace(true);
  setError("");

  try {
    await switchWorkspace(personalWorkspace.id);
  } catch (err) {
    setError(err.message || "Unable to switch workspace.");
  } finally {
    setIsSwitchingWorkspace(false);
  }
}

async function handleCheckout(event) {
  event.preventDefault();
  setError("");

  // Check account first.
  if (!user) {
    setError(
      "Please log in or create an account to proceed to checkout."
    );
    return;
  }

  // Accept both Personal and Business workspaces.
  if (
    !activeWorkspace ||
    !["personal", "business"].includes(activeWorkspace.type)
  ) {
    setError("Please select a valid workspace before checking out.");
    return;
  }

  if (items.length === 0) {
    setError("Your cart is empty.");
    return;
  }

  // Validate delivery details after account verification.
  const requiredFields = [
    "recipientName",
    "phone",
    "address",
    "city",
    "state",
  ];

  const missingField = requiredFields.find(
    (field) => !String(delivery[field] || "").trim()
  );

  if (missingField) {
    setError("Please complete all required delivery details.");
    return;
  }

  setIsCheckingOut(true);

    try {
      const result = await apiRequest("/api/orders/checkout", {
        method: "POST",
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
          })),
          delivery,
        }),
      });

      if (!result.authorizationUrl) {
        throw new Error("Paystack did not return a checkout link.");
      }

      window.location.assign(result.authorizationUrl);
    } catch (err) {
  console.error("Paystack checkout error:", err);

  setError(
    err.message ||
    "Checkout could not start. Please try again."
  );

  setIsCheckingOut(false);
}
  }

  return (
    <PublicLayout>
      <div className="cart-page">
        <div className="cart-heading">
          <div>
            <p className="cart-eyebrow">UPLINKA MARKETPLACE</p>
            <h1>Your shopping cart</h1>
            <p>
              {cartCount} {cartCount === 1 ? "item" : "items"} in your cart.
            </p>
          </div>

          <Link to="/marketplace" className="cart-back-link">
            <ArrowLeft size={16} />
            Continue shopping
          </Link>
        </div>

        {items.length === 0 ? (
          <section className="cart-empty">
            <ShoppingBag size={38} />
            <h2>Your cart is empty</h2>
            <p>Explore products and services from Uplinka businesses.</p>

            <Link to="/marketplace" className="cart-primary-button">
              Explore Marketplace
              <ArrowRight size={17} />
            </Link>
          </section>
        ) : (
          <div className="cart-layout">
            <section className="cart-items-panel">
              {items.map((item) => (
                <article className="cart-item" key={item.key}>
                  <div className="cart-item__image">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} />
                    ) : (
                      <ShoppingBag size={27} />
                    )}
                  </div>

                  <div className="cart-item__details">
                    <span>{item.category}</span>
                    <h3>{item.name}</h3>

                    {item.variantLabel && (
                      <small>{item.variantLabel}</small>
                    )}

                    <small>Sold by {item.seller.name}</small>

                    <strong>
                      {naira.format(item.price)}
                    </strong>

                    <div className="cart-item__quantity">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.key, item.quantity - 1)
                        }
                        disabled={item.quantity <= 1}
                        aria-label="Decrease quantity"
                      >
                        <Minus size={14} />
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.key, item.quantity + 1)
                        }
                        disabled={
                          item.quantity >= 20 ||
                          (
                            item.availableQuantity !== null &&
                            item.availableQuantity !== undefined &&
                            item.quantity >= item.availableQuantity
                          )
                        }
                        aria-label="Increase quantity"
                      >
                        <Plus size={14} />
                      </button>

                      <button
                        type="button"
                        className="cart-item__remove"
                        onClick={() => removeItem(item.key)}
                      >
                        <Trash2 size={15} />
                        Remove
                      </button>
                    </div>
                  </div>

                  <strong className="cart-item__total">
                    {naira.format(item.price * item.quantity)}
                  </strong>
                </article>
              ))}
            </section>

            <aside className="cart-checkout-panel">
              <h2>Order summary</h2>

              <div className="cart-summary-line">
                <span>Items ({cartCount})</span>
                <strong>{naira.format(subtotalKobo / 100)}</strong>
              </div>

              <div className="cart-summary-line">
                <span>Delivery</span>
                <strong>Arranged with seller</strong>
              </div>

              <div className="cart-summary-total">
                <span>Checkout total</span>
                <strong>{naira.format(subtotalKobo / 100)}</strong>
              </div>

              <p className="cart-delivery-note">
                Delivery fees are not included. Each seller will contact
                you to arrange delivery or collection.
              </p>

              <div className="cart-checkout-divider" />

              <h3>Delivery details</h3>

              {!user && (
  <div className="cart-login-notice">
    <strong>Your cart is ready.</strong>

    <p>
      Log in or create an account to proceed to secure checkout.
      Your cart will remain saved on this device.
    </p>

    <div className="cart-auth-actions">
      <Link to="/login">Log in</Link>
      <Link to="/signup">Create an account</Link>
    </div>
  </div>
)}

{user && activeWorkspace?.type === "business" && (
  <div className="cart-login-notice">
    <strong>Shopping as {activeWorkspace.name}</strong>

    <p>
      You can pay using this Business workspace. Your order will
      be recorded under it. To make a personal purchase, switch
      to your Personal workspace.
    </p>

    {personalWorkspace && (
      <button
        type="button"
        className="cart-switch-workspace-button"
        onClick={handleSwitchToPersonal}
        disabled={isSwitchingWorkspace}
      >
        {isSwitchingWorkspace
          ? "Switching workspace..."
          : "Switch to Personal workspace"}
      </button>
    )}
  </div>
)}

              <form onSubmit={handleCheckout} noValidate>
                <label>
                  Recipient name
                  <input
                    name="recipientName"
                    value={delivery.recipientName}
                    onChange={updateDelivery}
                    maxLength={100}
                    required
                  />
                </label>

                <label>
                  Recipient phone number
                  <input
                    name="phone"
                    type="tel"
                    value={delivery.phone}
                    onChange={updateDelivery}
                    maxLength={30}
                    required
                  />
                </label>

                <label>
  Your contact number (optional)

  <input
    name="contactPhone"
    type="tel"
    value={delivery.contactPhone}
    onChange={updateDelivery}
    maxLength={30}
    placeholder="Your own phone number"
  />

  <small>
    Sellers can use this number to contact you about your order.
    It will be shared with the sellers handling your purchase.
  </small>
</label>

                <label>
                  Delivery address
                  <textarea
                    name="address"
                    value={delivery.address}
                    onChange={updateDelivery}
                    maxLength={300}
                    rows={3}
                    required
                  />
                </label>

                <div className="cart-form-grid">
                  <label>
                    City
                    <input
                      name="city"
                      value={delivery.city}
                      onChange={updateDelivery}
                      maxLength={80}
                      required
                    />
                  </label>

                  <label>
                    State
                    <input
                      name="state"
                      value={delivery.state}
                      onChange={updateDelivery}
                      maxLength={80}
                      required
                    />
                  </label>
                </div>

                <label>
                  Delivery note (optional)
                  <textarea
                    name="note"
                    value={delivery.note}
                    onChange={updateDelivery}
                    maxLength={500}
                    rows={2}
                    placeholder="Any extra information for the seller..."
                  />
                </label>

                {error && (
                  <p className="cart-error" role="alert">
                    {error}
                  </p>
                )}

               <button
  type="submit"
  className="cart-primary-button cart-checkout-button"
  disabled={
    isCheckingOut ||
    status === "checking" ||
    isSwitchingWorkspace
  }
>
  {status === "checking"
    ? "Checking account..."
    : isCheckingOut
      ? "Opening Paystack..."
      : !user
        ? "Log in or create account to continue"
        : "Continue to Paystack"}

  <ArrowRight size={17} />
</button>

                <p className="cart-secure-note">
                  <MapPin size={13} />
                  Paystack test mode. No real money will be charged.
                </p>
              </form>
            </aside>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

export default CartPage;
