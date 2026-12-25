
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  ShieldCheck,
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

const initialDelivery = {
  recipientName: "",
  phone: "",
  contactPhone: "",
  address: "",
  city: "",
  state: "",
  note: "",
};

function CartPage() {
  const { user, status, activeWorkspace } = useAuth();

  const {
    items,
    cartCount,
    subtotalKobo,
    removeItem,
    updateQuantity,
  } = useCart();

  const [delivery, setDelivery] = useState(initialDelivery);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [error, setError] = useState("");

  // Populate recipient name when account information becomes available.
  useEffect(() => {
    if (user?.name) {
      setDelivery((current) => ({
        ...current,
        recipientName: current.recipientName || user.name,
      }));
    }
  }, [user?.name]);

  function updateDelivery(event) {
    const { name, value } = event.target;

    setDelivery((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleCheckout(event) {
    event.preventDefault();
    setError("");

    if (status === "checking") {
      setError("Please wait while we verify your account.");
      return;
    }

    if (!user) {
      setError("Please log in or create an account before checkout.");
      return;
    }

    // Both Personal and Business workspaces can make purchases.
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
          delivery: {
            recipientName: delivery.recipientName.trim(),
            phone: delivery.phone.trim(),
            contactPhone: delivery.contactPhone.trim(),
            address: delivery.address.trim(),
            city: delivery.city.trim(),
            state: delivery.state.trim(),
            note: delivery.note.trim(),
          },
        }),
      });

      if (!result.authorizationUrl) {
        throw new Error("Paystack did not return a checkout link.");
      }

      window.location.assign(result.authorizationUrl);
    } catch (err) {
      console.error("Checkout error:", err);

      setError(
        err.message || "Checkout could not start. Please try again."
      );

      setIsCheckingOut(false);
    }
  }

  const isAccountChecking = status === "checking";
  const isLoggedIn = Boolean(user);
  const canCheckout = isLoggedIn && Boolean(activeWorkspace);

  return (
    <PublicLayout>
      <div className="cart-page">
        {/* PAGE HEADER */}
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

        {/* EMPTY CART */}
        {items.length === 0 ? (
          <section className="cart-empty">
            <ShoppingBag size={38} />

            <h2>Your cart is empty</h2>

            <p>
              Explore products and services from Uplinka businesses.
            </p>

            <Link to="/marketplace" className="cart-primary-button">
              Explore Marketplace
              <ArrowRight size={17} />
            </Link>
          </section>
        ) : (
          <div className="cart-layout">
            {/* CART ITEMS */}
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

                    <small>
                      Sold by {item.seller?.name || "Uplinka seller"}
                    </small>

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

            {/* CHECKOUT PANEL */}
            <aside className="cart-checkout-panel">
              <h2>Order summary</h2>

              <div className="cart-summary-line">
                <span>Items ({cartCount})</span>

                <strong>
                  {naira.format(subtotalKobo / 100)}
                </strong>
              </div>

              <div className="cart-summary-line">
                <span>Delivery</span>

                <strong>Arranged with seller</strong>
              </div>

              <div className="cart-summary-total">
                <span>Checkout total</span>

                <strong>
                  {naira.format(subtotalKobo / 100)}
                </strong>
              </div>

              <p className="cart-delivery-note">
                Delivery fees are not included. Each seller will contact
                you to arrange delivery or collection.
              </p>

              <div className="cart-checkout-divider" />

              <h3>Delivery details</h3>

              {/* ACCOUNT CHECK */}
              {isAccountChecking ? (
                <div className="cart-login-notice">
                  <strong>Checking your account...</strong>

                  <p>
                    Please wait while Uplinka loads your account.
                  </p>
                </div>
              ) : !isLoggedIn ? (
                <div className="cart-login-notice">
                  <strong>Your cart is ready.</strong>

                  <p>
                    Log in or create an account to continue to secure
                    checkout. Your cart will remain saved on this device.
                  </p>

                  <div className="cart-auth-actions">
                    <Link to="/login">Log in</Link>

                    <Link to="/signup">Create an account</Link>
                  </div>
                </div>
              ) : !canCheckout ? (
                <div className="cart-login-notice">
                  <strong>Workspace unavailable</strong>

                  <p>
                    We couldn't identify your active workspace.
                    Please refresh your account and try again.
                  </p>
                </div>
              ) : (
                <>
                  {/* ACTIVE WORKSPACE INFORMATION */}
                  <div className="cart-login-notice">
                    <strong>
                      Shopping as {activeWorkspace.name}
                    </strong>

                    <p>
                      Your purchase will be recorded under this workspace.
                      You can shop and manage purchases from either your
                      Personal or Business workspace.
                    </p>
                  </div>

                  {/* DELIVERY FORM */}
                  <form onSubmit={handleCheckout} noValidate>
                    <label>
                      Recipient name

                      <input
                        name="recipientName"
                        value={delivery.recipientName}
                        onChange={updateDelivery}
                        maxLength={100}
                        placeholder="Who will receive the order?"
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
                        placeholder="+234..."
                        required
                      />

                      <small>
                        The seller can use this number to contact the
                        person receiving the order.
                      </small>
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
                        Sellers can use this number to contact you about
                        your purchase. It will be shared with the sellers
                        handling your order.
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
                        placeholder="Enter the delivery address"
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
                          placeholder="City"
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
                          placeholder="State"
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
                        placeholder="Extra information for the seller..."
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
                      disabled={isCheckingOut || !canCheckout}
                    >
                      {isCheckingOut
                        ? "Opening Paystack..."
                        : "Continue to Paystack"}

                      <ArrowRight size={17} />
                    </button>

                    <p className="cart-secure-note">
                      <ShieldCheck size={14} />
                      Secure checkout powered by Paystack.
                    </p>

                    <p className="cart-secure-note">
                      <MapPin size={13} />
                      Paystack test mode. No real money will be charged.
                    </p>
                  </form>
                </>
              )}
            </aside>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

export default CartPage;
