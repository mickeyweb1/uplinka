import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  ImagePlus,
  Package,
  Pencil,
  Plus,
  Search,
  Store,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

import {
  getBusinessProducts,
  saveBusinessProduct,
  deleteBusinessProduct,
  getLegacyBusinessProductCount,
  uploadBusinessProductImage,
  publishBusinessProduct,
unpublishBusinessProduct,
} from "../../data/businessProducts.js";

const categories = [
  "Agriculture",
  "Beauty & Personal Care",
  "Education",
  "Electronics",
  "Fashion",
  "Food & Beverages",
  "Home & Living",
  "Professional Services",
  "Repairs & Maintenance",
  "Technology",
];

const optionSuggestions = ["Colour", "Size", "Material", "Style", "Capacity", "Flavour"];

let idCounter = 0;
const makeId = () => `v-${Date.now()}-${idCounter++}`;

const newVariant = (attributes) => ({
  id: makeId(),
  attributes: attributes || [{ name: "Colour", value: "" }],
  quantity: "0",
  imageUrl: "",
});

const emptyForm = {
  type: "product",
  name: "",
  category: "",
  categoryOther: "",
  description: "",
  stockQuantity: "0",
  priceMode: "fixed",
  price: "",
  imageUrl: "",
  hasVariants: false,
  variants: [],
};

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2,
});

function formatPrice(product) {
  if (product.priceMode === "quote") return "Price on request";
  return naira.format(Number(product.price));
}

function totalStock(product) {
  return (product.variants || []).reduce((sum, v) => sum + (Number(v.quantity) || 0), 0);
}

function productToForm(product, { asCopy = false } = {}) {
  const savedCategory = product.category || "";
  const isStandard = categories.includes(savedCategory);

  return {
    type: product.type,
    name: asCopy ? `${product.name} (copy)` : product.name,
    category: isStandard ? savedCategory : savedCategory ? "Other" : "",
    categoryOther: !isStandard && savedCategory ? savedCategory : "",
    description: product.description || "",
    stockQuantity: String(product.stockQuantity ?? 0),
    priceMode: product.priceMode || "fixed",
    price: product.priceMode === "fixed" ? String(product.price) : "",
    imageUrl: product.imageUrl || "",
    hasVariants: Boolean(product.hasVariants),
    variants: (product.variants || []).map((variant) => ({
      id: makeId(),
      attributes: (variant.attributes || []).map((a) => ({
        name: a.name || "",
        value: a.value || "",
      })),
      quantity: String(variant.quantity ?? 0),
      imageUrl: variant.imageUrl || "",
    })),
  };
}

// Returns { field, message } for the first problem, or null.
function validate(form, finalCategory) {
  if (!form.name.trim()) {
    return { field: "listing-name", message: "Enter a name for your listing." };
  }

  if (!finalCategory) {
    return {
      field: form.category === "Other" ? "listing-custom-category" : "listing-category",
      message: "Choose a category, or type your own.",
    };
  }

  if (form.priceMode === "fixed" && !(Number(form.price) > 0)) {
    return { field: "listing-price", message: "Enter a price greater than zero." };
  }

  if (form.description.trim().length < 10) {
    return {
      field: "listing-description",
      message: "Add a short description (at least 10 characters).",
    };
  }

  if (
  form.type === "product" &&
  !form.hasVariants &&
  (
    form.stockQuantity === "" ||
    !Number.isInteger(Number(form.stockQuantity)) ||
    Number(form.stockQuantity) < 0
  )
) {
  return {
    field: "listing-stock",
    message: "Enter a valid whole-number stock quantity.",
  };
}


if (form.type === "product" && form.hasVariants) {
  if (form.variants.length === 0) {
    return {
      field: "listing-name",
      message: "Add at least one stock entry.",
    };
  }

  const seen = new Set();

  for (let i = 0; i < form.variants.length; i++) {
    const variant = form.variants[i];
    const label = `Stock entry ${i + 1}`;

    if (
      variant.quantity === "" ||
      !Number.isInteger(Number(variant.quantity)) ||
      Number(variant.quantity) < 0
    ) {
      return {
        field: `variant-${variant.id}`,
        message: `${label}: enter a valid whole-number quantity.`,
      };
    }

    const attributes = variant.attributes
      .map((a) => ({
        name: a.name.trim(),
        value: a.value.trim(),
      }))
      .filter((a) => a.name || a.value);

    const incomplete = attributes.some(
      (a) => !a.name || !a.value
    );

    if (incomplete) {
      return {
        field: `variant-${variant.id}`,
        message: `${label}: enter both the option name and value, or leave both empty.`,
      };
    }

    if (attributes.length > 0) {
      const key = attributes
        .map((a) => `${a.name.toLowerCase()}:${a.value.toLowerCase()}`)
        .sort()
        .join("|");

      if (seen.has(key)) {
        return {
          field: `variant-${variant.id}`,
          message: `${label} duplicates another variation.`,
        };
      }

      seen.add(key);
    }
  }
}


  return null;
}

function BusinessProductsPage() {
  const [products, setProducts] = useState([]);
  const [publicationId, setPublicationId] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [baseline, setBaseline] = useState(JSON.stringify(emptyForm));

  const [editingId, setEditingId] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");
  const [query, setQuery] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingVariantId, setUploadingVariantId] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const [notice, setNotice] = useState(null); // { type: "error" | "success", text }
  const [loadError, setLoadError] = useState("");

  const formRef = useRef(null);
  const [legacyDraftCount] = useState(() => getLegacyBusinessProductCount());

  const isEditing = Boolean(editingId);
  const isDirty = JSON.stringify(form) !== baseline;
  const busy = isSaving || isUploadingImage || Boolean(uploadingVariantId);

  /* ---------- load ---------- */

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setLoadError("");
      try {
        const saved = await getBusinessProducts();
        if (!cancelled) setProducts(saved);
      } catch (err) {
        if (!cancelled) setLoadError(err.message || "Unable to load your listings.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  /* ---------- toast auto-dismiss ---------- */

  useEffect(() => {
    if (!notice || notice.type === "error") return undefined;
    const timer = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  /* ---------- warn before leaving with unsaved changes ---------- */

  useEffect(() => {
    if (!isDirty) return undefined;
    const handler = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  /* ---------- derived ---------- */

  const counts = useMemo(
    () => ({
      all: products.length,
      product: products.filter((p) => p.type === "product").length,
      service: products.filter((p) => p.type === "service").length,
    }),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const matchesType = activeFilter === "all" || p.type === activeFilter;
      const matchesQuery = !q || `${p.name} ${p.category}`.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [products, activeFilter, query]);

  /* ---------- form helpers ---------- */

  function setField(name, value) {
    setForm((c) => ({ ...c, [name]: value }));
  }

  function updateField(event) {
    setField(event.target.name, event.target.value);
  }

  function changeType(type) {
    setForm((c) => ({ ...c, type }));
  }

  function changeCategory(event) {
    const category = event.target.value;
    setForm((c) => ({
      ...c,
      category,
      categoryOther: category === "Other" ? c.categoryOther : "",
    }));
  }

  function changePriceMode(mode) {
    setForm((c) => ({ ...c, priceMode: mode, price: mode === "quote" ? "" : c.price }));
  }

  function loadForm(nextForm, id = null) {
    setForm(nextForm);
    setBaseline(JSON.stringify(nextForm));
    setEditingId(id);
    setNotice(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetForm() {
    const fresh = { ...emptyForm };
    setForm(fresh);
    setBaseline(JSON.stringify(fresh));
    setEditingId(null);
  }

  function cancelEditing() {
    if (isDirty && !window.confirm("Discard your unsaved changes?")) return;
    resetForm();
    setNotice(null);
  }

  /* ---------- variants ---------- */

  function changeVariantMode(value) {
    setForm((c) => ({
      ...c,
      hasVariants: value,
      variants: value && c.variants.length === 0 ? [newVariant()] : c.variants,
    }));
  }

  const addVariant = () => setForm((c) => ({ ...c, variants: [...c.variants, newVariant()] }));

  function duplicateVariant(id) {
    setForm((c) => {
      const index = c.variants.findIndex((v) => v.id === id);
      if (index === -1) return c;
      const source = c.variants[index];
      const copy = {
        ...source,
        id: makeId(),
        attributes: source.attributes.map((a, i, all) =>
          i === all.length - 1 ? { ...a, value: "" } : { ...a }
        ),
      };
      const next = [...c.variants];
      next.splice(index + 1, 0, copy);
      return { ...c, variants: next };
    });
  }

  const removeVariant = (id) =>
    setForm((c) => ({ ...c, variants: c.variants.filter((v) => v.id !== id) }));

  const patchVariant = (id, patch) =>
    setForm((c) => ({
      ...c,
      variants: c.variants.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));

  const patchAttribute = (id, index, patch) =>
    setForm((c) => ({
      ...c,
      variants: c.variants.map((v) =>
        v.id === id
          ? { ...v, attributes: v.attributes.map((a, i) => (i === index ? { ...a, ...patch } : a)) }
          : v
      ),
    }));

  const addAttribute = (id) =>
    setForm((c) => ({
      ...c,
      variants: c.variants.map((v) =>
        v.id === id ? { ...v, attributes: [...v.attributes, { name: "Size", value: "" }] } : v
      ),
    }));

  const removeAttribute = (id, index) =>
    setForm((c) => ({
      ...c,
      variants: c.variants.map((v) =>
        v.id === id ? { ...v, attributes: v.attributes.filter((_, i) => i !== index) } : v
      ),
    }));

  /* ---------- images ---------- */

  async function uploadMainImage(file) {
    if (!file) return;
    setNotice(null);
    setIsUploadingImage(true);
    setUploadProgress(0);

    try {
      const result = await uploadBusinessProductImage(file, setUploadProgress);
      setField("imageUrl", result.imageUrl);
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Unable to upload image." });
    } finally {
      setIsUploadingImage(false);
      setUploadProgress(0);
    }
  }

  async function uploadVariantImage(id, file) {
    if (!file) return;
    setNotice(null);
    setUploadingVariantId(id);

    try {
      const result = await uploadBusinessProductImage(file);
      patchVariant(id, { imageUrl: result.imageUrl });
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Unable to upload image." });
    } finally {
      setUploadingVariantId(null);
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    if (isUploadingImage || isSaving) return;
    uploadMainImage(event.dataTransfer.files?.[0]);
  }

  /* ---------- save / delete ---------- */

  async function handleSubmit(event) {
    event.preventDefault();

    const finalCategory =
      form.category === "Other" ? form.categoryOther.trim() : form.category;

    const problem = validate(form, finalCategory);

    if (problem) {
      setNotice({ type: "error", text: problem.message });
      const el = document.getElementById(problem.field);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus?.({ preventScroll: true });
      return;
    }

    
const wasEditing = isEditing;

const useVariants =
  form.type === "product" && form.hasVariants;

const productData = {
  id: editingId || undefined,
  type: form.type,
  name: form.name.trim(),
  category: finalCategory,
  description: form.description.trim(),
  priceMode: form.priceMode,
  price: form.priceMode === "fixed"
    ? Number(form.price)
    : null,
  imageUrl: form.imageUrl.trim(),

  stockQuantity:
  form.type === "product" && !useVariants
    ? Number(form.stockQuantity)
    : 0,

  hasVariants: useVariants,

  variants: useVariants
    ? form.variants.map((v) => ({
        attributes: v.attributes
          .map((a) => ({
            name: a.name.trim(),
            value: a.value.trim(),
          }))
          .filter((a) => a.name && a.value),

        quantity: Number(v.quantity),
        imageUrl: v.imageUrl?.trim() || "",
      }))
    : [],
};


    setIsSaving(true);
    setNotice(null);

    try {
      const saved = await saveBusinessProduct(productData);

      setProducts((current) =>
        current.some((item) => item.id === saved.id)
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...current]
      );

      resetForm();
      setNotice({
        type: "success",
        text: wasEditing ? "Draft updated." : "Saved as a draft in your account.",
      });
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Could not save your listing." });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id) {
    setDeletingId(id);
    setNotice(null);

    try {
      await deleteBusinessProduct(id);
      setProducts((current) => current.filter((p) => p.id !== id));
      if (editingId === id) resetForm();
      setNotice({ type: "success", text: "Draft removed." });
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Could not remove this listing." });
    } finally {
      setDeletingId(null);
      setConfirmingId(null);
    }
  }

  async function handlePublicationChange(product) {
  if (publicationId) return;

  const isPublished = product.status === "published";

  setPublicationId(product.id);
  setNotice(null);

  try {
    const updatedProduct = isPublished
      ? await unpublishBusinessProduct(product.id)
      : await publishBusinessProduct(product.id);

    setProducts((current) =>
      current.map((item) =>
        item.id === product.id ? updatedProduct : item
      )
    );

    setNotice({
      type: "success",
      text: isPublished
        ? "Product unpublished successfully."
        : "Product published successfully.",
    });

  } catch (err) {
    setNotice({
      type: "error",
      text: err.message || "Unable to update product publication.",
    });
  } finally {
    setPublicationId(null);
  }
}

  /* ---------- render ---------- */

  const descriptionLeft = 1000 - form.description.length;

  return (
    <section className="business-products-page">
      <div className="business-products-heading">
        <div>
          <p className="dashboard-eyebrow">BUSINESS WORKSPACE</p>
          <h2>Products & Services</h2>
          <p>
            Add what your business offers. Everything you save here stays a
            private draft until campaigns go live.
          </p>
        </div>

        <Link to="/dashboard/business" className="business-products-back">
          <ArrowLeft size={17} />
          Dashboard
        </Link>
      </div>

      {legacyDraftCount > 0 && (
        <div className="business-products-notice">
          <ImagePlus size={19} />
          <p>
            You have {legacyDraftCount} older {legacyDraftCount === 1 ? "draft" : "drafts"} saved
            in this browser. They are not in your account yet and have not been deleted.
          </p>
        </div>
      )}

      {loadError && (
        <div className="business-products-message is-error" role="alert">
          {loadError}{" "}
          <button type="button" className="business-inline-link" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      )}

      <div className="business-products-layout">
        {/* ============ FORM ============ */}
        <form className="business-product-form" onSubmit={handleSubmit} ref={formRef} noValidate>
          <div className="business-product-form__heading">
            <div>
              <span className="business-products-step">
                {isEditing ? "EDITING LISTING" : "NEW LISTING"}
              </span>
              <h3>{isEditing ? "Update your listing" : "Add a product or service"}</h3>
            </div>

            {(isEditing || isDirty) && (
              <button
                type="button"
                className="business-product-cancel"
                onClick={cancelEditing}
                aria-label={isEditing ? "Cancel editing" : "Clear form"}
                title={isEditing ? "Cancel editing" : "Clear form"}
              >
                <X size={19} />
              </button>
            )}
          </div>

          {/* TYPE */}
          <fieldset className="business-form-section">
            <legend>What are you adding?</legend>

            <div className="business-product-type-options">
              {[
                { value: "product", label: "Product", hint: "Physical goods you sell.", Icon: Package },
                { value: "service", label: "Service", hint: "Work or expertise you provide.", Icon: Store },
              ].map(({ value, label, hint, Icon }) => (
                <button
                  key={value}
                  type="button"
                  className={"business-product-type-card" + (form.type === value ? " is-selected" : "")}
                  onClick={() => changeType(value)}
                  aria-pressed={form.type === value}
                >
                  <span className="business-product-type-card__icon">
                    <Icon size={24} />
                  </span>
                  <span className="business-product-type-card__content">
                    <strong>{label}</strong>
                    <small>{hint}</small>
                  </span>
                  <span className="business-product-type-card__check">
                    {form.type === value && <CheckCircle2 size={20} />}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          {/* BASICS */}
          <fieldset className="business-form-section">
            <legend>The basics</legend>

            <div className="business-product-field">
              <label htmlFor="listing-name">
                {form.type === "product" ? "Product name" : "Service name"}
              </label>
              <input
                id="listing-name"
                name="name"
                type="text"
                value={form.name}
                onChange={updateField}
                placeholder={form.type === "product" ? "e.g. Wireless headphones" : "e.g. Website design"}
                maxLength={90}
                autoComplete="off"
              />
            </div>

            <div className="business-product-field">
              <label htmlFor="listing-category">Category</label>
              <select id="listing-category" name="category" value={form.category} onChange={changeCategory}>
                <option value="">Choose a category</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
                <option value="Other">Other</option>
              </select>

              {form.category === "Other" && (
                <div className="business-product-custom-category">
                  <label htmlFor="listing-custom-category">Your category</label>
                  <input
                    id="listing-custom-category"
                    name="categoryOther"
                    type="text"
                    value={form.categoryOther}
                    onChange={updateField}
                    placeholder="e.g. Sports equipment"
                    maxLength={60}
                  />
                </div>
              )}
            </div>

            <div className="business-product-field">
              <label htmlFor="listing-description">Description</label>
              <textarea
                id="listing-description"
                name="description"
                rows={5}
                value={form.description}
                onChange={updateField}
                placeholder="What is it, who is it for, and what makes it worth choosing?"
                maxLength={1000}
              />
              <span className={"business-product-character-count" + (descriptionLeft < 100 ? " is-low" : "")}>
                {descriptionLeft} characters left
              </span>
            </div>
          </fieldset>

          {/* PRICING */}
          <fieldset className="business-form-section">
            <legend>Pricing</legend>

            <div className="business-segmented" role="radiogroup" aria-label="Pricing type">
              {[
                { value: "fixed", label: "Fixed price" },
                { value: "quote", label: "Price on request" },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={form.priceMode === option.value}
                  className={form.priceMode === option.value ? "is-active" : ""}
                  onClick={() => changePriceMode(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {!form.hasVariants && (
  <div className="business-product-field">
    <label htmlFor="listing-stock">
      Quantity in stock
    </label>

    <input
      id="listing-stock"
      name="stockQuantity"
      type="number"
      min="0"
      step="1"
      inputMode="numeric"
      value={form.stockQuantity}
      onChange={updateField}
    />

    <span className="business-product-help">
      Enter how many units are currently available.
    </span>
  </div>
)}

            {form.priceMode === "fixed" ? (
              <div className="business-product-field">
                <label htmlFor="listing-price">Price</label>
                <div className="business-product-price-input">
                  <span>₦</span>
                  <input
                    id="listing-price"
                    name="price"
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    onChange={updateField}
                    placeholder="25000"
                  />
                </div>
                {Number(form.price) > 0 && (
                  <span className="business-product-help">
                    Customers will see <strong>{naira.format(Number(form.price))}</strong>
                  </span>
                )}
              </div>
            ) : (
              <p className="business-product-help">
                Customers will see "Price on request" and contact you for a quote.
              </p>
            )}
          </fieldset>

          {/* VARIANTS */}
          {form.type === "product" && (
            <fieldset className="business-form-section">
              <legend>Options</legend>

              <div className="business-segmented" role="radiogroup" aria-label="Does this product have options?">
                <button
                  type="button"
                  role="radio"
                  aria-checked={!form.hasVariants}
                  className={!form.hasVariants ? "is-active" : ""}
                  onClick={() => changeVariantMode(false)}
                >
                  Single item
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={form.hasVariants}
                  className={form.hasVariants ? "is-active" : ""}
                  onClick={() => changeVariantMode(true)}
                >
                  Has sizes, colours or other options
                </button>
              </div>

              {!form.hasVariants && (
  <div className="business-product-field">
    <label htmlFor="listing-stock">
      Quantity in stock
    </label>

    <input
      id="listing-stock"
      name="stockQuantity"
      type="number"
      min="0"
      step="1"
      inputMode="numeric"
      value={form.stockQuantity}
      onChange={updateField}
    />

    <span className="business-product-help">
      How many units are currently available?
    </span>
  </div>
)}

              {form.hasVariants && (
                <div className="business-variant-area">
                  <datalist id="variant-option-names">
                    {optionSuggestions.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>

                  <div className="business-variant-summary">
                    <span>
                      <strong>{form.variants.length}</strong>{" "}
                      {form.variants.length === 1 ? "variation" : "variations"}
                    </span>
                    <span>
                      <strong>
                        {form.variants.reduce((s, v) => s + (Number(v.quantity) || 0), 0)}
                      </strong>{" "}
                      in stock
                    </span>
                  </div>

                  {form.variants.map((variant, index) => (
                    <div className="business-variant-card" key={variant.id} id={`variant-${variant.id}`} tabIndex={-1}>
                      <div className="business-variant-card__top">
                        <strong>Variation {index + 1}</strong>
                        <div className="business-variant-card__tools">
                          <button type="button" onClick={() => duplicateVariant(variant.id)} title="Duplicate this variation">
                            <Copy size={14} /> Duplicate
                          </button>
                          <button
                            type="button"
                            onClick={() => removeVariant(variant.id)}
                            disabled={form.variants.length === 1}
                            className="is-danger"
                          >
                            <X size={14} /> Remove
                          </button>
                        </div>
                      </div>

                      {variant.attributes.map((attribute, ai) => (
                        <div className="business-variant-row" key={ai}>
                          <input
                            type="text"
                            list="variant-option-names"
                            value={attribute.name}
                            onChange={(e) => patchAttribute(variant.id, ai, { name: e.target.value })}
                            placeholder="Option name (optional)"
                            aria-label="Option name"
                            maxLength={40}
                          />
                          <input
                            type="text"
                            value={attribute.value}
                            onChange={(e) => patchAttribute(variant.id, ai, { value: e.target.value })}
                           placeholder="Option value (optional)"
                            aria-label="Option value"
                            maxLength={60}
                          />
                          {variant.attributes.length > 1 && (
                            <button
                              type="button"
                              className="business-variant-row__remove"
                              onClick={() => removeAttribute(variant.id, ai)}
                              aria-label="Remove option"
                            >
                              <X size={15} />
                            </button>
                          )}
                        </div>
                      ))}

                      {variant.attributes.length < 5 && (
                        <button type="button" className="business-text-button" onClick={() => addAttribute(variant.id)}>
                          <Plus size={14} /> Add another option (e.g. Size)
                        </button>
                      )}

                      <div className="business-variant-footer">
                        <label className="business-variant-stock">
                          <span>Quantity in stock *</span>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            inputMode="numeric"
                            value={variant.quantity}
                            onChange={(e) => patchVariant(variant.id, { quantity: e.target.value })}
                          />
                        </label>

                        <div className="business-variant-image">
                          {variant.imageUrl ? (
                            <>
                              <img src={variant.imageUrl} alt="" />
                              <button
                                type="button"
                                onClick={() => patchVariant(variant.id, { imageUrl: "" })}
                                aria-label="Remove variation image"
                              >
                                <X size={13} />
                              </button>
                            </>
                          ) : (
                            <label className={uploadingVariantId === variant.id ? "is-busy" : ""}>
                              <UploadCloud size={16} />
                              <span>{uploadingVariantId === variant.id ? "Uploading..." : "Add photo"}</span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                disabled={Boolean(uploadingVariantId)}
                                onChange={(e) => {
                                  uploadVariantImage(variant.id, e.target.files?.[0]);
                                  e.target.value = "";
                                }}
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    className="business-product-variant__add"
                    onClick={addVariant}
                    disabled={form.variants.length >= 100}
                  >
                    <Plus size={17} /> Add another variation
                  </button>

                  <p className="business-product-help">
                    Example: Black + Size 42 + 2 in stock. Each combination should appear once.
                  </p>
                </div>
              )}
            </fieldset>
          )}

          {/* IMAGE */}
          <fieldset className="business-form-section">
            <legend>
              Main photo <span className="business-product-optional">Optional</span>
            </legend>

            {form.imageUrl ? (
              <div className="business-product-image-preview">
                <img src={form.imageUrl} alt="Listing preview" />
                <button type="button" disabled={isUploadingImage} onClick={() => setField("imageUrl", "")}>
                  <X size={15} /> Remove photo
                </button>
              </div>
            ) : (
              <label
                className={"business-dropzone" + (isDragging ? " is-dragging" : "") + (isUploadingImage ? " is-busy" : "")}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
              >
                <UploadCloud size={26} />
                <strong>{isUploadingImage ? `Uploading... ${uploadProgress}%` : "Tap to choose or drop a photo"}</strong>
                <span>JPG, PNG or WebP, up to 5 MB</span>

                {isUploadingImage && (
                  <span
                    className="business-product-upload-progress"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={uploadProgress}
                  >
                    <span className="business-product-upload-progress__bar" style={{ width: `${uploadProgress}%` }} />
                  </span>
                )}

                <input
                  id="listing-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={isUploadingImage || isSaving}
                  onChange={(e) => {
                    uploadMainImage(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            )}
          </fieldset>

          <div className="business-form-actions">
            <button type="submit" className="business-product-submit" disabled={busy}>
              {isSaving ? (
                "Saving..."
              ) : isUploadingImage || uploadingVariantId ? (
                "Uploading photo..."
              ) : isEditing ? (
                <>
                  <Pencil size={17} /> Update draft
                </>
              ) : (
                <>
                  <Plus size={18} /> Save as draft
                </>
              )}
            </button>

            <p className="business-product-form__footnote">
              Saving a draft does not publish it or create a campaign.
            </p>
          </div>
        </form>

        {/* ============ LIST ============ */}
        <div className="business-product-list">
          <div className="business-product-list__heading">
            <div>
              <h3>Your listings</h3>
              <p>
                {counts.all} saved {counts.all === 1 ? "listing" : "listings"}
              </p>
            </div>
            <span className="business-product-count">{counts.all}</span>
          </div>

          {counts.all > 0 && (
            <div className="business-list-search">
              <Search size={16} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or category"
                aria-label="Search your listings"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
                  <X size={15} />
                </button>
              )}
            </div>
          )}

          <div className="business-product-filters">
            {[
              { label: "All", value: "all" },
              { label: "Products", value: "product" },
              { label: "Services", value: "service" },
            ].map((filter) => (
              <button
                key={filter.value}
                type="button"
                className={activeFilter === filter.value ? "active" : ""}
                aria-pressed={activeFilter === filter.value}
                onClick={() => setActiveFilter(filter.value)}
              >
                {filter.label} <span className="business-filter-count">{counts[filter.value]}</span>
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="business-product-list__items" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div className="business-product-skeleton" key={i} />
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="business-product-list__items">
              {filteredProducts.map((product) => {
                const variantCount = product.hasVariants ? product.variants?.length || 0 : 0;
                const isConfirming = confirmingId === product.id;

                return (
                  <article
                    className={"business-product-card" + (editingId === product.id ? " is-editing" : "")}
                    key={product.id}
                  >
                    <div className="business-product-card__image">
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt="" />
                      ) : product.type === "product" ? (
                        <Package size={24} />
                      ) : (
                        <Store size={24} />
                      )}
                    </div>

                    <div className="business-product-card__details">
                      <div className="business-product-card__badges">
                        <span>{product.type === "product" ? "Product" : "Service"}</span>
                        <span
  className={
    product.status === "published"
      ? "business-product-published"
      : "business-product-draft"
  }
>
  {product.status === "published"
    ? "Published"
    : product.status === "draft"
      ? "Draft"
      : product.status}
</span>
                        {variantCount > 0 && (
                          <span className="business-stock-pill">
                            {variantCount} {variantCount === 1 ? "variation" : "variations"} · {totalStock(product)} in stock
                          </span>
                        )}
                      </div>

                      <h4>{product.name}</h4>
                      <p>{product.category}</p>
                      <strong>{formatPrice(product)}</strong>

                      <small>
                        Updated{" "}
                        {new Date(product.updatedAt).toLocaleDateString("en-NG", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </small>

                      {isConfirming && (
                        <div className="business-confirm" role="alertdialog" aria-label="Confirm removal">
                          <span>Remove this draft?</span>
                          <button
                            type="button"
                            className="is-danger"
                            disabled={deletingId === product.id}
                            onClick={() => handleDelete(product.id)}
                          >
                            {deletingId === product.id ? "Removing..." : "Remove"}
                          </button>
                          <button type="button" onClick={() => setConfirmingId(null)}>
                            Keep
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="business-product-card__actions">
{["draft", "published"].includes(product.status) && (
  <>
    <button
      type="button"
      className="business-product-publication-button"
      disabled={publicationId === product.id}
      onClick={() => handlePublicationChange(product)}
      title={
        product.status === "published"
          ? "Unpublish product"
          : "Publish product"
      }
    >
      {publicationId === product.id
        ? "Please wait..."
        : product.status === "published"
          ? "Unpublish"
          : "Publish"}
    </button>

    {product.status === "published" && (
      <small className="business-published-edit-note">
        Unpublish to edit this listing.
      </small>
    )}
  </>
)}

{product.status === "draft" && (
  <>
                      <button
                        type="button"
                        onClick={() => loadForm(productToForm(product), product.id)}
                        aria-label={"Edit " + product.name}
                        title="Edit"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(product.id)}
                        aria-label={"Delete " + product.name}
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>

                      </>
)}
                                            <button
                        type="button"
                        onClick={() => loadForm(productToForm(product, { asCopy: true }))}
                        aria-label={"Duplicate " + product.name}
                        title="Duplicate as a new draft"
                      >
                        <Copy size={16} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="business-product-empty">
              <div>{activeFilter === "service" ? <Store size={26} /> : <ImagePlus size={26} />}</div>
              <h4>
                {products.length === 0
                  ? "No listings yet"
                  : query
                    ? `Nothing matches "${query}"`
                    : "No listings in this filter"}
              </h4>
              <p>
                {products.length === 0
                  ? "Your first product or service takes about a minute. Use the form to get started."
                  : "Try a different search or filter."}
              </p>
              {products.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveFilter("all");
                    setQuery("");
                  }}
                >
                  Show all listings
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* TOAST */}
      <div className="business-toast-region" aria-live="polite">
        {notice && (
          <div className={`business-toast is-${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>
            {notice.type === "error" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
            <span>{notice.text}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message">
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default BusinessProductsPage;
