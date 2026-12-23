import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "uplinka_marketplace_cart_v1";

function readCart() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error("Unable to save cart:", error);
    }
  }, [items]);

  const addItem = useCallback((listing, options = {}) => {
    if (
      listing.priceMode !== "fixed" ||
      !Number.isFinite(Number(listing.price)) ||
      Number(listing.price) <= 0
    ) {
      return {
        success: false,
        message: "This listing needs a price quotation.",
      };
    }

    const variantId = options.variantId || "";

    let selectedVariant = null;

    if (listing.hasVariants) {
      selectedVariant = (listing.variants || []).find(
        (variant) => variant.id === variantId
      );

      if (!selectedVariant) {
        return {
          success: false,
          message: "Choose an available product option first.",
        };
      }

      if (Number(selectedVariant.quantity) < 1) {
        return {
          success: false,
          message: "This option is out of stock.",
        };
      }
    }

    const key = `${listing.id}:${variantId}`;

    const existing = items.find((item) => item.key === key);
    const nextQuantity = (existing?.quantity || 0) + 1;

    const availableQuantity =
  listing.type === "service"
    ? null
    : selectedVariant
      ? Number(selectedVariant.quantity)
      : Number(listing.stockQuantity ?? 0);

if (
  listing.type === "product" &&
  (!Number.isInteger(availableQuantity) ||
    availableQuantity < 1)
) {
  return {
    success: false,
    message: "This product is out of stock.",
  };
}

    if (nextQuantity > 20) {
      return {
        success: false,
        message: "Maximum quantity per listing is 20.",
      };
    }

    if (
      availableQuantity !== null &&
      nextQuantity > availableQuantity
    ) {
      return {
        success: false,
        message: "There is not enough stock for that quantity.",
      };
    }

    const variantLabel = selectedVariant
      ? (selectedVariant.attributes || [])
          .map((attribute) => `${attribute.name}: ${attribute.value}`)
          .join(" · ")
      : "";

    const cartItem = {
      key,
      productId: listing.id,
      variantId,
      name: listing.name,
      type: listing.type,
      category: listing.category,
      imageUrl:
        selectedVariant?.imageUrl ||
        listing.imageUrl ||
        "",
      variantLabel,
      availableQuantity,
      price: Number(listing.price),
      priceMode: listing.priceMode,
      quantity: nextQuantity,
      seller: {
        name: listing.seller?.name || "Uplinka business",
        storeSlug: listing.seller?.storeSlug || "",
      },
    };

    setItems((current) => {
      const exists = current.some((item) => item.key === key);

      if (exists) {
        return current.map((item) =>
          item.key === key ? cartItem : item
        );
      }

      return [...current, cartItem];
    });

    return { success: true };
  }, [items]);

  const removeItem = useCallback((key) => {
    setItems((current) =>
      current.filter((item) => item.key !== key)
    );
  }, []);

  const updateQuantity = useCallback((key, quantity) => {
    const nextQuantity = Number(quantity);

    if (
      !Number.isInteger(nextQuantity) ||
      nextQuantity < 1 ||
      nextQuantity > 20
    ) {
      return;
    }

    setItems((current) =>
      current.map((item) => {
        if (item.key !== key) return item;

        if (
          item.availableQuantity !== null &&
          item.availableQuantity !== undefined &&
          nextQuantity > item.availableQuantity
        ) {
          return item;
        }

        return {
          ...item,
          quantity: nextQuantity,
        };
      })
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const subtotalKobo = items.reduce(
    (total, item) =>
      total + Math.round(item.price * 100) * item.quantity,
    0
  );

  const value = useMemo(
    () => ({
      items,
      cartCount,
      subtotalKobo,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    }),
    [
      items,
      cartCount,
      subtotalKobo,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    ]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
