import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Package,
  Pencil,
  Plus,
  Store,
  Trash2,
  X,
} from "lucide-react";

import {
  getBusinessProducts,
  saveBusinessProduct,
  deleteBusinessProduct,
  getLegacyBusinessProductCount,
  uploadBusinessProductImage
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


const emptyForm = {
  type: "product",
  name: "",
  category: "",
  categoryOther: "",
  description: "",
  priceMode: "fixed",
  price: "",
  imageUrl: "",
  hasVariants: false,
  variants: [],
};


function formatPrice(product) {
  if (product.priceMode === "quote") {
    return "Price on request";
  }

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(Number(product.price));
}

function BusinessProductsPage() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ ...emptyForm });

  const [editingId, setEditingId] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
const [uploadProgress, setUploadProgress] = useState(0);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [legacyDraftCount] = useState(() =>
    getLegacyBusinessProductCount()
  );

  const isEditing = Boolean(editingId);

  // LOAD PRODUCTS FROM MONGODB
  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      setIsLoading(true);
      setError("");

      try {
        const savedProducts = await getBusinessProducts();

        if (!cancelled) {
          setProducts(savedProducts);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Unable to load your listings."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredProducts = products.filter((product) => {
    if (activeFilter === "all") return true;

    return product.type === activeFilter;
  });

function updateField(event) {
  const { name, value } = event.target;

  setForm((current) => ({
    ...current,
    [name]: value,
  }));
}


function changeVariantMode(value) {
  setForm((current) => ({
    ...current,
    hasVariants: value,
    variants:
      value && current.variants.length === 0
        ? [
            {
              attributes: [{ name: "Colour", value: "" }],
              quantity: "0",
              imageUrl: "",
            },
          ]
        : current.variants,
  }));
}

function addVariant() {
  setForm((current) => ({
    ...current,
    variants: [
      ...current.variants,
      {
        attributes: [{ name: "Colour", value: "" }],
        quantity: "0",
        imageUrl: "",
      },
    ],
  }));
}

function removeVariant(index) {
  setForm((current) => ({
    ...current,
    variants: current.variants.filter((_, i) => i !== index),
  }));
}

function updateVariant(index, field, value) {
  setForm((current) => ({
    ...current,
    variants: current.variants.map((variant, i) =>
      i === index
        ? { ...variant, [field]: value }
        : variant
    ),
  }));
}

function updateVariantAttribute(index, attributeIndex, field, value) {
  setForm((current) => ({
    ...current,
    variants: current.variants.map((variant, i) => {
      if (i !== index) return variant;

      return {
        ...variant,
        attributes: variant.attributes.map((attribute, j) =>
          j === attributeIndex
            ? { ...attribute, [field]: value }
            : attribute
        ),
      };
    }),
  }));
}

function addVariantAttribute(index) {
  setForm((current) => ({
    ...current,
    variants: current.variants.map((variant, i) =>
      i === index
        ? {
            ...variant,
            attributes: [
              ...variant.attributes,
              { name: "Size", value: "" },
            ],
          }
        : variant
    ),
  }));
}

function removeVariantAttribute(index, attributeIndex) {
  setForm((current) => ({
    ...current,
    variants: current.variants.map((variant, i) =>
      i === index
        ? {
            ...variant,
            attributes: variant.attributes.filter(
              (_, j) => j !== attributeIndex
            ),
          }
        : variant
    ),
  }));
}


// SELECT AND UPLOAD PRODUCT IMAGE
async function handleImageChange(event) {
  const input = event.currentTarget;
  const file = input.files?.[0];

  if (!file) return;

  setError("");
  setSuccess("");

  setIsUploadingImage(true);
  setUploadProgress(0);

  try {
    const result = await uploadBusinessProductImage(
      file,
      setUploadProgress
    );

    setForm((current) => ({
      ...current,
      imageUrl: result.imageUrl,
    }));

    setSuccess(
      "Image uploaded successfully. Save your listing to keep it."
    );
  } catch (err) {
    setError(err.message || "Unable to upload image.");
  } finally {
    setIsUploadingImage(false);
    setUploadProgress(0);
    input.value = "";
  }
}

  function changeType(type) {
    setForm((current) => ({
      ...current,
      type,
    }));
  }

  function changeCategory(event) {
    const category = event.target.value;

    setForm((current) => ({
      ...current,
      category,
      categoryOther:
        category === "Other" ? current.categoryOther : "",
    }));
  }

  function resetForm() {
    setForm({ ...emptyForm });
    setEditingId(null);
    setError("");
  }

  // CREATE OR UPDATE LISTING
  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const finalCategory =
      form.category === "Other"
        ? form.categoryOther.trim()
        : form.category;

    if (!finalCategory) {
      setError("Please choose or enter a category.");
      return;
    }

    if (
      form.priceMode === "fixed" &&
      (!Number.isFinite(Number(form.price)) ||
        Number(form.price) <= 0)
    ) {
      setError("Enter a valid price greater than zero.");
      return;
    }

    const currentEditingId = editingId;

    
const productData = {
  id: currentEditingId || undefined,
  type: form.type,
  name: form.name.trim(),
  category: finalCategory,
  description: form.description.trim(),
  priceMode: form.priceMode,
  price:
    form.priceMode === "fixed"
      ? Number(form.price)
      : null,
  imageUrl: form.imageUrl.trim(),

  hasVariants: form.type === "product" && form.hasVariants,

  variants:
    form.type === "product" && form.hasVariants
      ? form.variants.map((variant) => ({
          attributes: variant.attributes.map((attribute) => ({
            name: attribute.name.trim(),
            value: attribute.value.trim(),
          })),
          quantity: Number(variant.quantity),
          imageUrl: variant.imageUrl?.trim() || "",
        }))
      : [],
};


    setIsSaving(true);

    try {
      const savedProduct = await saveBusinessProduct(productData);

      setProducts((current) => {
        const alreadyExists = current.some(
          (item) => item.id === savedProduct.id
        );

        if (alreadyExists) {
          return current.map((item) =>
            item.id === savedProduct.id
              ? savedProduct
              : item
          );
        }

        return [savedProduct, ...current];
      });

      setSuccess(
        currentEditingId
          ? "Your draft listing has been updated."
          : "Your listing has been saved to your account."
      );

      resetForm();
    } catch (err) {
      setError(
        err.message || "Could not save your listing."
      );
    } finally {
      setIsSaving(false);
    }
  }

  // EDIT LISTING
  function handleEdit(product) {
    const savedCategory = product.category || "";
    const isStandardCategory = categories.includes(savedCategory);

    setEditingId(product.id);

    setForm({
      type: product.type,
      name: product.name,
      category: isStandardCategory
        ? savedCategory
        : savedCategory
          ? "Other"
          : "",
      categoryOther:
        !isStandardCategory && savedCategory
          ? savedCategory
          : "",
      description: product.description || "",
      hasVariants: Boolean(product.hasVariants),

variants: (product.variants || []).map((variant) => ({
  attributes: (variant.attributes || []).map((attribute) => ({
    name: attribute.name || "",
    value: attribute.value || "",
  })),
  quantity: String(variant.quantity ?? 0),
  imageUrl: variant.imageUrl || "",
})),
      priceMode: product.priceMode || "fixed",
      price:
        product.priceMode === "fixed"
          ? String(product.price)
          : "",
      imageUrl: product.imageUrl || "",
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // DELETE LISTING
  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Remove this draft listing? This cannot be undone."
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setDeletingId(id);

    try {
      await deleteBusinessProduct(id);

      setProducts((current) =>
        current.filter((product) => product.id !== id)
      );

      if (editingId === id) {
        resetForm();
      }

      setSuccess("Draft listing removed.");
    } catch (err) {
      setError(
        err.message || "Could not remove this listing."
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="business-products-page">
      <div className="business-products-heading">
        <div>
          <p className="dashboard-eyebrow">
            BUSINESS WORKSPACE
          </p>

          <h2>Products & Services</h2>

          <p>
            Manage the products and services your business offers.
            Your listings are now saved to your Uplinka account.
          </p>
        </div>

        <Link
          to="/dashboard/business"
          className="business-products-back"
        >
          <ArrowLeft size={17} />
          Dashboard
        </Link>
      </div>

      <div className="business-products-notice">
        <Package size={19} />

        <p>
          Database mode: your listings are saved to your account.
          They remain private drafts and are not visible to
          promoters or customers yet.
        </p>
      </div>

      {legacyDraftCount > 0 && (
        <div className="business-products-notice">
          <ImagePlus size={19} />

          <p>
            You have {legacyDraftCount} previous browser
            {legacyDraftCount === 1 ? " draft" : " drafts"}.
            They have not been migrated to your account yet.
            They have not been deleted. Keep this browser data
            until we complete the migration.
          </p>
        </div>
      )}

      {error && (
        <div
          className="business-products-message is-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          className="business-products-message is-success"
          role="status"
        >
          {success}
        </div>
      )}

      <div className="business-products-layout">
        {/* PRODUCT FORM */}

        <form
          className="business-product-form"
          onSubmit={handleSubmit}
        >
          <div className="business-product-form__heading">
            <div>
              <span className="business-products-step">
                {isEditing ? "EDIT LISTING" : "NEW LISTING"}
              </span>

              <h3>
                {isEditing
                  ? "Update your listing"
                  : "Add a product or service"}
              </h3>
            </div>

            {isEditing && (
              <button
                type="button"
                className="business-product-cancel"
                onClick={resetForm}
                aria-label="Cancel editing"
              >
                <X size={19} />
              </button>
            )}
          </div>

          {/* TYPE */}

          <div className="business-product-field">
            <label>What are you adding?</label>

            <div className="business-product-type-options">
              <button
                type="button"
                className={
                  "business-product-type-card " +
                  (form.type === "product" ? "is-selected" : "")
                }
                onClick={() => changeType("product")}
                aria-pressed={form.type === "product"}
              >
                <span className="business-product-type-card__icon">
                  <Package size={25} />
                </span>

                <span className="business-product-type-card__content">
                  <strong>Product</strong>
                  <small>
                    Physical goods your business sells.
                  </small>
                </span>

                <span className="business-product-type-card__check">
                  {form.type === "product" && (
                    <CheckCircle2 size={20} />
                  )}
                </span>
              </button>

              <button
                type="button"
                className={
                  "business-product-type-card " +
                  (form.type === "service" ? "is-selected" : "")
                }
                onClick={() => changeType("service")}
                aria-pressed={form.type === "service"}
              >
                <span className="business-product-type-card__icon">
                  <Store size={25} />
                </span>

                <span className="business-product-type-card__content">
                  <strong>Service</strong>
                  <small>
                    Services or professional work you provide.
                  </small>
                </span>

                <span className="business-product-type-card__check">
                  {form.type === "service" && (
                    <CheckCircle2 size={20} />
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* NAME */}

          <div className="business-product-field">
            <label htmlFor="listing-name">
              {form.type === "product"
                ? "Product name"
                : "Service name"}
            </label>

            <input
              id="listing-name"
              name="name"
              type="text"
              value={form.name}
              onChange={updateField}
              placeholder={
                form.type === "product"
                  ? "e.g. Wireless headphones"
                  : "e.g. Website design service"
              }
              maxLength={90}
              required
            />
          </div>

          {/* CATEGORY */}

          <div className="business-product-field">
            <label htmlFor="listing-category">
              Category
            </label>

            <select
              id="listing-category"
              name="category"
              value={form.category}
              onChange={changeCategory}
              required
            >
              <option value="">Choose a category</option>

              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}

              <option value="Other">Other</option>
            </select>

            {form.category === "Other" && (
              <div className="business-product-custom-category">
                <label htmlFor="listing-custom-category">
                  Enter your category
                </label>

                <input
                  id="listing-custom-category"
                  name="categoryOther"
                  type="text"
                  value={form.categoryOther}
                  onChange={updateField}
                  placeholder="e.g. Sports equipment"
                  maxLength={60}
                  required
                />

                <span className="business-product-help">
                  Enter the category that best describes your listing.
                </span>
              </div>
            )}
          </div>

          {/* PRICING */}

          <div className="business-product-field">
            <label>Pricing</label>

            <div className="business-product-price-options">
              <label>
                <input
                  type="radio"
                  name="priceMode"
                  value="fixed"
                  checked={form.priceMode === "fixed"}
                  onChange={updateField}
                />
                Fixed price
              </label>

              <label>
                <input
                  type="radio"
                  name="priceMode"
                  value="quote"
                  checked={form.priceMode === "quote"}
                  onChange={updateField}
                />
                Price on request
              </label>
            </div>
          </div>

          {form.priceMode === "fixed" && (
            <div className="business-product-field">
              <label htmlFor="listing-price">
                Price (NGN)
              </label>

              <div className="business-product-price-input">
                <span>₦</span>

                <input
                  id="listing-price"
                  name="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={updateField}
                  placeholder="e.g. 25000"
                  required
                />
              </div>
            </div>
          )}

          {/* DESCRIPTION */}

          <div className="business-product-field">
            <label htmlFor="listing-description">
              Description
            </label>

            <textarea
              id="listing-description"
              name="description"
              rows={5}
              value={form.description}
              onChange={updateField}
              placeholder="Describe what you are offering, its features or the service you provide..."
              maxLength={1000}
              required
            />

            <span className="business-product-character-count">
              {form.description.length}/1000 characters
            </span>
          </div>
          
          
{/* PRODUCT VARIATIONS */}

{form.type === "product" && (
  <div className="business-product-variants">
    <div className="business-product-variants__heading">
      <div>
        <h4>Product options</h4>
        <p>
          Does this product come in different sizes,
          colours or other variations?
        </p>
      </div>
    </div>

    <div className="business-product-variants__choices">
      <label
        className={
          !form.hasVariants ? "is-selected" : ""
        }
      >
        <input
          type="radio"
          name="hasVariants"
          checked={!form.hasVariants}
          onChange={() => changeVariantMode(false)}
        />
        <span>
          <strong>No</strong>
          <small>Keep the normal listing form.</small>
        </span>
      </label>

      <label
        className={
          form.hasVariants ? "is-selected" : ""
        }
      >
        <input
          type="radio"
          name="hasVariants"
          checked={form.hasVariants}
          onChange={() => changeVariantMode(true)}
        />
        <span>
          <strong>Yes</strong>
          <small>Add different options and quantities.</small>
        </span>
      </label>
    </div>

    {form.hasVariants && (
      <div className="business-product-variants__list">
        <div className="business-product-variants__info">
          <strong>Your variations</strong>
          <span>
            Add each available combination separately.
          </span>
        </div>

        {form.variants.map((variant, index) => (
          <div
            className="business-product-variant"
            key={index}
          >
            <div className="business-product-variant__top">
              <strong>Variation {index + 1}</strong>

              <button
                type="button"
                onClick={() => removeVariant(index)}
                disabled={form.variants.length === 1}
                aria-label={`Remove variation ${index + 1}`}
              >
                <X size={16} />
                Remove
              </button>
            </div>

            {variant.attributes.map((attribute, attributeIndex) => (
              <div
                className="business-product-variant__attribute"
                key={attributeIndex}
              >
                <div>
                  <label>Option name</label>
                  <input
                    type="text"
                    value={attribute.name}
                    onChange={(event) =>
                      updateVariantAttribute(
                        index,
                        attributeIndex,
                        "name",
                        event.target.value
                      )
                    }
                    placeholder="e.g. Colour"
                    maxLength={40}
                    required
                  />
                </div>

                <div>
                  <label>Option value</label>
                  <input
                    type="text"
                    value={attribute.value}
                    onChange={(event) =>
                      updateVariantAttribute(
                        index,
                        attributeIndex,
                        "value",
                        event.target.value
                      )
                    }
                    placeholder="e.g. Black"
                    maxLength={60}
                    required
                  />
                </div>

                {variant.attributes.length > 1 && (
                  <button
                    type="button"
                    className="business-product-variant__remove-attribute"
                    onClick={() =>
                      removeVariantAttribute(index, attributeIndex)
                    }
                    aria-label="Remove option"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            ))}

            {variant.attributes.length < 5 && (
              <button
                type="button"
                className="business-product-variant__add-option"
                onClick={() => addVariantAttribute(index)}
              >
                <Plus size={15} />
                Add another option
              </button>
            )}

            <div className="business-product-variant__quantity">
              <label>Available quantity</label>
              <input
                type="number"
                min="0"
                step="1"
                value={variant.quantity}
                onChange={(event) =>
                  updateVariant(index, "quantity", event.target.value)
                }
                required
              />
            </div>

            <div className="business-product-variant__quantity">
              <label>
                Variation image
                <span className="business-product-optional">
                  Optional
                </span>
              </label>
              <input
                type="url"
                value={variant.imageUrl}
                onChange={(event) =>
                  updateVariant(index, "imageUrl", event.target.value)
                }
                placeholder="Paste an image URL"
              />
              <small>
                You can leave this empty to use the main listing image.
              </small>
            </div>
          </div>
        ))}

        <button
          type="button"
          className="business-product-variant__add"
          onClick={addVariant}
          disabled={form.variants.length >= 100}
        >
          <Plus size={17} />
          Add another variation
        </button>

        <p className="business-product-help">
          Example: Black / Size 42 / Quantity 2.
          Each combination should be entered only once.
        </p>
      </div>
    )}
  </div>
)}


          {/* IMAGE URL */}

{/* PRODUCT IMAGE UPLOAD */}

<div className="business-product-field">
  <label htmlFor="listing-image">
    Listing image

    <span className="business-product-optional">
      Optional
    </span>
  </label>

  <input
    id="listing-image"
    type="file"
    accept="image/jpeg,image/png,image/webp"
    onChange={handleImageChange}
    disabled={isUploadingImage || isSaving}
  />

  <span className="business-product-help">
    Choose an image from your phone or computer.
    JPG, PNG and WebP are supported. Maximum size: 5 MB.
  </span>

  {isUploadingImage && (
    <div className="business-product-upload-status">
      <div
        className="business-product-upload-progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={uploadProgress}
      >
        <div
          className="business-product-upload-progress__bar"
          style={{ width: `${uploadProgress}%` }}
        />
      </div>

      <span>
        Uploading image... {uploadProgress}%
      </span>
    </div>
  )}

  {form.imageUrl && (
    <div className="business-product-image-preview">
      <img
        src={form.imageUrl}
        alt="Listing preview"
      />

      <button
        type="button"
        disabled={isUploadingImage}
        onClick={() =>
          setForm((current) => ({
            ...current,
            imageUrl: "",
          }))
        }
      >
        <X size={15} />
        Remove image
      </button>
    </div>
  )}
</div>

          <button
            type="submit"
            className="business-product-submit"
           disabled={isSaving || isUploadingImage}
          >
            {isSaving ? (
              "Saving..."
            ) : isEditing ? (
              <>
                <Pencil size={17} />
                Update draft
              </>
            ) : (
              <>
                <Plus size={18} />
                Save as draft
              </>
            )}
          </button>

          <p className="business-product-form__footnote">
            Saving a draft does not publish it or create a campaign.
          </p>
        </form>

        {/* SAVED LISTINGS */}

        <div className="business-product-list">
          <div className="business-product-list__heading">
            <div>
              <h3>Your listings</h3>

              <p>
                {products.length}{" "}
                {products.length === 1 ? "listing" : "listings"} saved
              </p>
            </div>

            <span className="business-product-count">
              {products.length}
            </span>
          </div>

          {/* FILTERS */}

          <div className="business-product-filters">
            {[
              { label: "All", value: "all" },
              { label: "Products", value: "product" },
              { label: "Services", value: "service" },
            ].map((filter) => (
              <button
                key={filter.value}
                type="button"
                className={
                  activeFilter === filter.value ? "active" : ""
                }
                aria-pressed={activeFilter === filter.value}
                onClick={() => setActiveFilter(filter.value)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="business-product-empty">
              <p>Loading your listings...</p>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="business-product-list__items">
              {filteredProducts.map((product) => (
                <article
                  className="business-product-card"
                  key={product.id}
                >
                  <div className="business-product-card__image">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                      />
                    ) : product.type === "product" ? (
                      <Package size={24} />
                    ) : (
                      <Store size={24} />
                    )}
                  </div>

                  <div className="business-product-card__details">
                    <div className="business-product-card__badges">
                      <span>
                        {product.type === "product"
                          ? "Product"
                          : "Service"}
                      </span>

                      <span className="business-product-draft">
                        Draft
                      </span>
                    </div>

                    <h4>{product.name}</h4>

                    <p>{product.category}</p>

                    <strong>{formatPrice(product)}</strong>

                    <small>
                      Updated{" "}
                      {new Date(product.updatedAt).toLocaleDateString(
                        "en-NG",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </small>
                  </div>

                  <div className="business-product-card__actions">
                    <button
                      type="button"
                      onClick={() => handleEdit(product)}
                      aria-label={"Edit " + product.name}
                      title="Edit listing"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(product.id)}
                      disabled={deletingId === product.id}
                      aria-label={"Delete " + product.name}
                      title="Delete listing"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="business-product-empty">
              <div>
                {activeFilter === "service" ? (
                  <Store size={26} />
                ) : (
                  <ImagePlus size={26} />
                )}
              </div>

              <h4>
                {products.length === 0
                  ? "No listings yet"
                  : "No listings in this category"}
              </h4>

              <p>
                {products.length === 0
                  ? "Add your first product or service using the form."
                  : "Try another filter to see your saved listings."}
              </p>

              {products.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveFilter("all")}
                >
                  Show all listings
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default BusinessProductsPage;
