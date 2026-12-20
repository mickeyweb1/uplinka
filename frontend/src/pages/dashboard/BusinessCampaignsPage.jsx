
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  ClipboardList,
  Megaphone,
  Package,
  Pencil,
  Plus,
  Trash2,
  X,
  Send
} from 'lucide-react'

import { getBusinessProducts } from '../../data/businessProducts.js'
import {
  getBusinessCampaigns,
  saveBusinessCampaign,
  deleteBusinessCampaign,
  submitBusinessCampaignForReview,
  getLegacyBusinessCampaignCount,
} from '../../data/businessCampaigns.js'

const emptyForm = {
  productId: '',
  title: '',
  description: '',
  rewardType: 'percentage',
  rewardValue: '',
  requirements: '',
}

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID()
  }

  return `campaign-${Date.now()}-${Math.random()
    .toString(16)
    .slice(2)}`
}

function formatNaira(value) {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(value)
}


function getTotalStock(product) {
  if (!product?.hasVariants) return null;

  return (Array.isArray(product.variants) ? product.variants : [])
    .reduce(
      (total, variant) => total + (Number(variant.quantity) || 0),
      0
    );
}


function formatReward(campaign) {
  if (campaign.rewardType === 'percentage') {
    return `${campaign.rewardValue}% of a verified sale`
  }

  return `${formatNaira(campaign.rewardValue)} per verified sale`
}

function BusinessCampaignsPage() {
const [products, setProducts] = useState([])
const [isLoadingProducts, setIsLoadingProducts] = useState(true)
const [productLoadError, setProductLoadError] = useState('')
  
const [campaigns, setCampaigns] = useState([]);

const [isLoadingCampaigns, setIsLoadingCampaigns] = useState(true);
const [campaignLoadError, setCampaignLoadError] = useState("");

const [isSaving, setIsSaving] = useState(false);
const [deletingId, setDeletingId] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);

const [legacyCampaignCount] = useState(() =>
  getLegacyBusinessCampaignCount()
);


  const [form, setForm] = useState({ ...emptyForm })
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const isEditing = Boolean(editingId)
  // Always work with arrays, even if an unexpected value is received.
const productList = Array.isArray(products)
  ? products
  : []

const campaignList = Array.isArray(campaigns)
  ? campaigns
  : []

const selectedProduct = productList.find(
  (product) => product.id === form.productId
)

  const rewardNumber = Number(form.rewardValue)

  useEffect(() => {
  let cancelled = false

  async function loadProducts() {
    setIsLoadingProducts(true)
    setProductLoadError('')

    try {
      const result = await getBusinessProducts()

      if (!cancelled) {
        setProducts(
          Array.isArray(result) ? result : []
        )
      }
    } catch (error) {
      if (!cancelled) {
        setProductLoadError(
          error.message || 'Unable to load your products and services.'
        )
      }
    } finally {
      if (!cancelled) {
        setIsLoadingProducts(false)
      }
    }
  }

  loadProducts()

  return () => {
    cancelled = true
  }
}, [])

  // LOAD CAMPAIGNS FROM MONGODB
useEffect(() => {
  let cancelled = false;

  async function loadCampaigns() {
    setIsLoadingCampaigns(true);
    setCampaignLoadError("");

    try {
      const result = await getBusinessCampaigns();

      if (!cancelled) {
        setCampaigns(Array.isArray(result) ? result : []);
      }
    } catch (error) {
      if (!cancelled) {
        setCampaignLoadError(
          error.message || "Unable to load your campaigns."
        );
      }
    } finally {
      if (!cancelled) {
        setIsLoadingCampaigns(false);
      }
    }
  }

  loadCampaigns();

  return () => {
    cancelled = true;
  };
}, []);

  const estimatedReward =
    selectedProduct?.priceMode === 'fixed' &&
    Number(selectedProduct.price) > 0 &&
    rewardNumber > 0
      ? form.rewardType === 'percentage'
        ? (Number(selectedProduct.price) * rewardNumber) / 100
        : rewardNumber
      : null

  function updateField(event) {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  function resetForm() {
    setForm({ ...emptyForm })
    setEditingId(null)
    setError('')
  }

async function handleSubmit(event) {
  event.preventDefault();

  setError("");
  setSuccess("");

  const product = productList.find(
    (item) => item.id === form.productId
  );

  if (!product) {
    setError("Select one of your saved products or services first.");
    return;
  }

  const rewardValue = Number(form.rewardValue);

  if (!Number.isFinite(rewardValue) || rewardValue <= 0) {
    setError("Enter a valid commission amount.");
    return;
  }

  if (
    form.rewardType === "percentage" &&
    rewardValue > 100
  ) {
    setError("Percentage commission cannot be more than 100%.");
    return;
  }

  const currentEditingId = editingId;

  const campaignData = {
    id: currentEditingId || undefined,
    productId: product.id,
    title: form.title.trim(),
    description: form.description.trim(),
    rewardType: form.rewardType,
    rewardValue,
    requirements: form.requirements.trim(),
  };

  setIsSaving(true);

  try {
    const savedCampaign = await saveBusinessCampaign(campaignData);

    setCampaigns((current) => {
      const exists = current.some(
        (item) => item.id === savedCampaign.id
      );

      if (exists) {
        return current.map((item) =>
          item.id === savedCampaign.id
            ? savedCampaign
            : item
        );
      }

      return [savedCampaign, ...current];
    });

    setSuccess(
      currentEditingId
        ? "Campaign draft updated."
        : "Campaign draft saved successfully."
    );

    resetForm();
  } catch (error) {
    setError(
      error.message || "Could not save your campaign."
    );
  } finally {
    setIsSaving(false);
  }
}

  function handleEdit(campaign) {
    setEditingId(campaign.id)

    setForm({
      productId: campaign.productId,
      title: campaign.title,
      description: campaign.description,
      rewardType: campaign.rewardType,
      rewardValue: String(campaign.rewardValue),
      requirements: campaign.requirements,
    })

    setError('')
    setSuccess('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

async function handleDelete(id) {
  const confirmed = window.confirm(
    "Delete this campaign draft? This cannot be undone."
  );

  if (!confirmed) return;

  setError("");
  setSuccess("");
  setDeletingId(id);

  try {
    await deleteBusinessCampaign(id);

    setCampaigns((current) =>
      current.filter((campaign) => campaign.id !== id)
    );

    if (editingId === id) {
      resetForm();
    }

    setSuccess("Campaign draft deleted.");
  } catch (error) {
    setError(
      error.message || "Could not delete this campaign."
    );
  } finally {
    setDeletingId(null);
  }
}

  async function handleSubmitForReview(campaign) {
  const confirmed = window.confirm(
    `Submit "${campaign.title}" for admin review?\n\n` +
    "You will not be able to edit it while it is being reviewed."
  );

  if (!confirmed) return;

  setError("");
  setSuccess("");
  setSubmittingId(campaign.id);

  try {
    const updatedCampaign =
      await submitBusinessCampaignForReview(campaign.id);

    setCampaigns((current) =>
      current.map((item) =>
        item.id === updatedCampaign.id
          ? updatedCampaign
          : item
      )
    );

    setSuccess("Campaign submitted successfully. It is now awaiting admin review.");
  } catch (error) {
    setError(
      error.message || "Unable to submit campaign for review."
    );
  } finally {
    setSubmittingId(null);
  }
}

  return (
    <section className="business-campaigns-page">
      <div className="business-campaigns-heading">
        <div>
          <p className="dashboard-eyebrow">
            BUSINESS WORKSPACE
          </p>

          <h2>Campaigns</h2>

          <p>
            Create promotional campaigns for your products and
            services. Set the commission and explain what promoters
            need to do.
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

            {legacyCampaignCount > 0 && (
  <div className="business-products-notice">
    <ClipboardList size={19} />

    <p>
      You have {legacyCampaignCount} previous campaign
      {legacyCampaignCount === 1 ? " draft" : " drafts"}
      saved in this browser. They have not been deleted,
      but they have not been migrated to MongoDB.
    </p>
  </div>
)}

<div className="business-campaigns-notice">
  <Megaphone size={19} />

  <p>
    Your campaign drafts are saved to your Uplinka account
    and can be accessed across your devices. They remain
    private and are not visible to promoters. Campaign
    tracking and payments are not active yet.
  </p>
</div>

      {error && (
        <div className="business-products-message is-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="business-products-message is-success" role="status">
          {success}
        </div>
      )}

      {isLoadingProducts ? (
  <div className="business-product-empty">
    <Package size={26} />
    <h4>Loading your products...</h4>
    <p>Connecting to your saved business listings.</p>
  </div>
) : productLoadError ? (
  <div
    className="business-products-message is-error"
    role="alert"
  >
    {productLoadError}
  </div>
) : products.length === 0 ? (
        <div className="business-product-empty">
          <div>
            <Package size={27} />
          </div>

          <h4>Add a product or service first</h4>

          <p>
            Campaigns need to be connected to something your
            business offers. Create a product or service listing
            before setting up a campaign.
          </p>

          <Link
            to="/dashboard/business/products"
            className="button"
          >
            Add a product or service
            <Plus size={16} />
          </Link>
        </div>
      ) : (
        <div className="business-campaigns-layout">
          <form
            className="business-campaign-form"
            onSubmit={handleSubmit}
          >
            <div className="business-campaign-form__heading">
              <div>
                <span className="business-products-step">
                  {isEditing ? 'EDIT CAMPAIGN' : 'NEW CAMPAIGN'}
                </span>

                <h3>
                  {isEditing
                    ? 'Update campaign draft'
                    : 'Create a campaign'}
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

            <div className="business-product-field">
              <label htmlFor="campaign-product">
                Choose a product or service
              </label>

              <select
                id="campaign-product"
                name="productId"
                value={form.productId}
                onChange={updateField}
                required
              >
                <option value="">Select a listing</option>

               
{products.map((product) => (
  <option key={product.id} value={product.id}>
    {product.name} — {product.type}
    {product.hasVariants
      ? ` · ${getTotalStock(product)} in stock`
      : ""}
  </option>
))}

              </select>
            </div>

           
{selectedProduct && (
  <div className="business-campaign-selected-product">
    <Package size={18} />

    <div>
      <strong>{selectedProduct.name}</strong>

      <span>
        {selectedProduct.category} ·{" "}
        {selectedProduct.priceMode === "quote"
          ? "Price on request"
          : formatNaira(selectedProduct.price)}
      </span>

      {selectedProduct.hasVariants && (
        <span>
          {selectedProduct.variants?.length || 0} stock entries ·{" "}
          {getTotalStock(selectedProduct)} units in stock
        </span>
      )}
    </div>
  </div>
)}


            <div className="business-product-field">
              <label htmlFor="campaign-title">
                Campaign name
              </label>

              <input
                id="campaign-title"
                name="title"
                type="text"
                value={form.title}
                onChange={updateField}
                placeholder="e.g. Promote our new product"
                maxLength={90}
                required
              />
            </div>

            <div className="business-product-field">
              <label htmlFor="campaign-description">
                Campaign description
              </label>

              <textarea
                id="campaign-description"
                name="description"
                rows={4}
                value={form.description}
                onChange={updateField}
                placeholder="Explain what the campaign is about and what you want to achieve..."
                maxLength={1000}
                required
              />

              <span className="business-product-character-count">
                {form.description.length}/1000 characters
              </span>
            </div>

            <div className="business-campaign-divider" />

            <div className="business-campaign-section-title">
              <h4>Commission structure</h4>
              <p>
                Choose how a promoter will be rewarded for a
                verified qualifying sale.
              </p>
            </div>

            <div className="business-product-field">
              <label>Commission type</label>

              <div className="business-product-price-options">
                <label>
                  <input
                    type="radio"
                    name="rewardType"
                    value="percentage"
                    checked={form.rewardType === 'percentage'}
                    onChange={updateField}
                  />
                  Percentage
                </label>

                <label>
                  <input
                    type="radio"
                    name="rewardType"
                    value="fixed"
                    checked={form.rewardType === 'fixed'}
                    onChange={updateField}
                  />
                  Fixed amount
                </label>
              </div>
            </div>

            <div className="business-product-field">
              <label htmlFor="campaign-reward">
                {form.rewardType === 'percentage'
                  ? 'Commission percentage'
                  : 'Commission amount (NGN)'}
              </label>

              <div className="business-campaign-reward-input">
                {form.rewardType === 'fixed' && <span>₦</span>}

                <input
                  id="campaign-reward"
                  name="rewardValue"
                  type="number"
                  min="0.01"
                  max={
                    form.rewardType === 'percentage'
                      ? 100
                      : undefined
                  }
                  step="0.01"
                  value={form.rewardValue}
                  onChange={updateField}
                  placeholder={
                    form.rewardType === 'percentage'
                      ? 'e.g. 10'
                      : 'e.g. 1500'
                  }
                  required
                />

                {form.rewardType === 'percentage' && <span>%</span>}
              </div>
            </div>

            {estimatedReward !== null && (
              <div className="business-campaign-estimate">
                <Check size={17} />

                <p>
                  Based on the product's saved price, the estimated
                  reward is <strong>{formatNaira(estimatedReward)}</strong>{' '}
                  per verified sale. This is an illustration, not
                  a recorded earning.
                </p>
              </div>
            )}

            <div className="business-product-field">
              <label htmlFor="campaign-requirements">
                Promoter requirements and instructions
              </label>

              <textarea
                id="campaign-requirements"
                name="requirements"
                rows={5}
                value={form.requirements}
                onChange={updateField}
                placeholder="Explain how promoters should share the offer, what they must avoid and how a qualifying sale is recognised..."
                maxLength={1500}
                required
              />

              <span className="business-product-character-count">
                {form.requirements.length}/1500 characters
              </span>
            </div>

            <div className="business-campaign-approval">
              <div>
                <strong>Promoter approval</strong>
                <p>
                  You will review applications before someone can
                  participate in this campaign.
                </p>
              </div>

              <span>Manual review</span>
            </div>

           <button
  type="submit"
  className="business-product-submit"
  disabled={isSaving}
>
  {isSaving ? (
    "Saving..."
  ) : isEditing ? (
    <>
      <Pencil size={17} />
      Update campaign draft
    </>
  ) : (
    <>
      <Plus size={18} />
      Save campaign draft
    </>
  )}
</button>

           <p className="business-product-form__footnote">
  Save your campaign as a draft first. You can then submit it
  for admin review from your campaign list.
</p>
          </form>

          <div className="business-campaign-list">
            <div className="business-campaign-list__heading">
              <div>
                <h3>Your campaigns</h3>
                <p>
                  {campaigns.length}{' '}
                  {campaigns.length === 1 ? 'draft' : 'drafts'} saved
                </p>
              </div>

              <span>{campaigns.length}</span>
            </div>

            {isLoadingCampaigns ? (
  <div className="business-product-empty">
    <p>Loading your campaigns...</p>
  </div>
) : campaignLoadError ? (
  <div className="business-products-message is-error">
    {campaignLoadError}
  </div>
) : campaigns.length > 0 ? (
              <div className="business-campaign-list__items">
                {campaigns.map((campaign) => {
  const status = campaign.status || "draft";

  const statusLabels = {
    draft: "Draft",
    pending: "Pending review",
    active: "Approved",
    rejected: "Rejected",
    paused: "Paused",
  };

  const canEdit = ["draft", "rejected"].includes(status);

  return (
    <article
      className="business-campaign-card"
      key={campaign.id}
    >
      <div className="business-campaign-card__top">
        <span
          className={`business-campaign-status business-campaign-status--${status}`}
        >
          {statusLabels[status] || "Draft"}
        </span>

        <span>
          {campaign.productType === "service"
            ? "Service"
            : "Product"}
        </span>
      </div>

      <h4>{campaign.title}</h4>

      <p className="business-campaign-card__product">
        Linked listing: {campaign.productName}
      </p>

      <p>{campaign.description}</p>

      <div className="business-campaign-card__reward">
        {formatReward(campaign)}
      </div>

      <div className="business-campaign-card__approval">
        Manual promoter approval
      </div>

      {status === "pending" && (
        <p className="business-campaign-review-note">
          Your campaign has been submitted and is waiting for admin review.
        </p>
      )}

      {status === "rejected" && campaign.reviewNote && (
        <div className="business-campaign-rejection">
          <strong>Admin feedback</strong>
          <p>{campaign.reviewNote}</p>
          <small>Edit the campaign and save it again to resubmit.</small>
        </div>
      )}

      {status === "active" && (
        <p className="business-campaign-review-note">
          Your campaign has been approved. Promoter discovery and campaign
          tracking are still being connected.
        </p>
      )}

      {status === "paused" && (
        <p className="business-campaign-review-note">
          This campaign is currently paused.
        </p>
      )}

      <div className="business-campaign-card__actions">
        {status === "draft" && (
          <button
            type="button"
            onClick={() => handleSubmitForReview(campaign)}
            disabled={submittingId === campaign.id}
          >
            <Send size={15} />
            {submittingId === campaign.id
              ? "Submitting..."
              : "Submit for review"}
          </button>
        )}

        {canEdit && (
          <>
            <button
              type="button"
              onClick={() => handleEdit(campaign)}
            >
              <Pencil size={15} />
              Edit
            </button>

            <button
              type="button"
              onClick={() => handleDelete(campaign.id)}
              disabled={deletingId === campaign.id}
            >
              <Trash2 size={15} />
              {deletingId === campaign.id
                ? "Deleting..."
                : "Delete"}
            </button>
          </>
        )}
      </div>
    </article>
  );
})}
              </div>
            ) : (
              <div className="business-product-empty">
                <div>
                  <ClipboardList size={26} />
                </div>

                <h4>No campaign drafts yet</h4>

                <p>
                  Create your first campaign using the form.
                  Your saved drafts will appear here.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default BusinessCampaignsPage
