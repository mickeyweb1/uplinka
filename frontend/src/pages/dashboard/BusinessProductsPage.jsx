
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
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
} from 'lucide-react'

import {
  getBusinessProducts,
  saveBusinessProduct,
  deleteBusinessProduct,
} from '../../data/businessProducts.js'

const categories = [
  'Agriculture',
  'Beauty & Personal Care',
  'Education',
  'Electronics',
  'Fashion',
  'Food & Beverages',
  'Home & Living',
  'Professional Services',
  'Repairs & Maintenance',
  'Technology',
]

const MAX_IMAGE_SIZE = 1.5 * 1024 * 1024

const emptyForm = {
  type: 'product',
  name: '',
  category: '',
  categoryOther: '',
  description: '',
  priceMode: 'fixed',
  price: '',
  image: '',
}

function formatPrice(product) {
  if (product.priceMode === 'quote') {
    return 'Price on request'
  }

  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(product.price)
}

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(
      new Error('The selected image could not be read.')
    )

    reader.readAsDataURL(file)
  })
}

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID()
  }

  return `draft-${Date.now()}-${Math.random()
    .toString(16)
    .slice(2)}`
}

function BusinessProductsPage() {
  const [products, setProducts] = useState(
    () => getBusinessProducts()
  )

  const [form, setForm] = useState({ ...emptyForm })
  const [editingId, setEditingId] = useState(null)
  const [activeFilter, setActiveFilter] = useState('all')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const imageInputRef = useRef(null)

  const isEditing = Boolean(editingId)

  const filteredProducts = products.filter((product) => {
    if (activeFilter === 'all') return true
    return product.type === activeFilter
  })

  function updateField(event) {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  function changeType(type) {
    setForm((current) => ({
      ...current,
      type,
    }))
  }

  function changeCategory(event) {
    const category = event.target.value

    setForm((current) => ({
      ...current,
      category,
      categoryOther:
        category === 'Other' ? current.categoryOther : '',
    }))
  }

  function resetForm() {
    setForm({ ...emptyForm })
    setEditingId(null)
    setError('')

    if (imageInputRef.current) {
      imageInputRef.current.value = ''
    }
  }

  async function handleImageChange(event) {
    const file = event.target.files?.[0]

    if (!file) return

    setError('')

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.')
      event.target.value = ''
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError('Please choose an image smaller than 1.5 MB.')
      event.target.value = ''
      return
    }

    try {
      const image = await readImageFile(file)

      setForm((current) => ({
        ...current,
        image,
      }))
    } catch {
      setError('The image could not be loaded. Try another file.')
    }
  }

  function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setSuccess('')

    const finalCategory =
      form.category === 'Other'
        ? form.categoryOther.trim()
        : form.category

    if (!finalCategory) {
      setError('Please choose or enter a category.')
      return
    }

    const existingProduct = products.find(
      (product) => product.id === editingId
    )

    const now = new Date().toISOString()

    const product = {
      id: editingId || createId(),
      type: form.type,
      name: form.name.trim(),
      category: finalCategory,
      description: form.description.trim(),
      priceMode: form.priceMode,
      price:
        form.priceMode === 'fixed'
          ? Number(form.price)
          : null,
      image: form.image,
      status: 'draft',
      createdAt: existingProduct?.createdAt || now,
      updatedAt: now,
    }

    const result = saveBusinessProduct(product)

    if (!result.success) {
      setError(
        'Could not save this listing in browser storage. Try a smaller image or remove the image and save again.'
      )
      return
    }

    setProducts(result.products)

    setSuccess(
      isEditing
        ? 'Your draft listing has been updated.'
        : 'Your listing has been saved as a draft.'
    )

    resetForm()
  }

  function handleEdit(product) {
    const savedCategory = product.category || ''
    const isStandardCategory = categories.includes(savedCategory)

    setEditingId(product.id)

    setForm({
      type: product.type,
      name: product.name,
      category: isStandardCategory
        ? savedCategory
        : savedCategory
          ? 'Other'
          : '',
      categoryOther:
        !isStandardCategory && savedCategory !== 'Other'
          ? savedCategory
          : '',
      description: product.description,
      priceMode: product.priceMode,
      price:
        product.priceMode === 'fixed'
          ? String(product.price)
          : '',
      image: product.image || '',
    })

    setError('')
    setSuccess('')

    if (imageInputRef.current) {
      imageInputRef.current.value = ''
    }

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  function handleDelete(id) {
    const confirmed = window.confirm(
      'Remove this draft listing? This cannot be undone.'
    )

    if (!confirmed) return

    const result = deleteBusinessProduct(id)

    if (!result.success) {
      setError('Could not remove this listing. Please try again.')
      return
    }

    setProducts(result.products)

    if (editingId === id) {
      resetForm()
    }

    setSuccess('Draft listing removed.')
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
            Add the products and services your business offers.
            Your listings will be saved as drafts until publishing
            is connected.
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
          Draft mode: these listings are saved only in this browser.
          They are not visible to promoters or customers yet.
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

      <div className="business-products-layout">
        <form
          className="business-product-form"
          onSubmit={handleSubmit}
        >
          <div className="business-product-form__heading">
            <div>
              <span className="business-products-step">
                {isEditing ? 'EDIT LISTING' : 'NEW LISTING'}
              </span>

              <h3>
                {isEditing
                  ? 'Update your listing'
                  : 'Add a product or service'}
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

          {/* PRODUCT OR SERVICE SELECTION */}

          <div className="business-product-field">
            <label>What are you adding?</label>

            <div className="business-product-type-options">
              <button
                type="button"
                className={`business-product-type-card ${
                  form.type === 'product' ? 'is-selected' : ''
                }`}
                onClick={() => changeType('product')}
                aria-pressed={form.type === 'product'}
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
                  {form.type === 'product' && (
                    <CheckCircle2 size={20} />
                  )}
                </span>
              </button>

              <button
                type="button"
                className={`business-product-type-card ${
                  form.type === 'service' ? 'is-selected' : ''
                }`}
                onClick={() => changeType('service')}
                aria-pressed={form.type === 'service'}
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
                  {form.type === 'service' && (
                    <CheckCircle2 size={20} />
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* NAME */}

          <div className="business-product-field">
            <label htmlFor="listing-name">
              {form.type === 'product'
                ? 'Product name'
                : 'Service name'}
            </label>

            <input
              id="listing-name"
              name="name"
              type="text"
              value={form.name}
              onChange={updateField}
              placeholder={
                form.type === 'product'
                  ? 'e.g. Wireless headphones'
                  : 'e.g. Website design service'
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

            {form.category === 'Other' && (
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
                  autoFocus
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
                  checked={form.priceMode === 'fixed'}
                  onChange={updateField}
                />
                Fixed price
              </label>

              <label>
                <input
                  type="radio"
                  name="priceMode"
                  value="quote"
                  checked={form.priceMode === 'quote'}
                  onChange={updateField}
                />
                Price on request
              </label>
            </div>
          </div>

          {form.priceMode === 'fixed' && (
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

          {/* IMAGE */}

          <div className="business-product-field">
            <label htmlFor="listing-image">
              Listing image
              <span className="business-product-optional">
                Optional
              </span>
            </label>

            <input
              ref={imageInputRef}
              id="listing-image"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
            />

            <span className="business-product-help">
              Choose an image up to 1.5 MB. This is stored in
              your browser for this preview.
            </span>
          </div>

          {form.image && (
            <div className="business-product-image-preview">
              <img src={form.image} alt="Listing preview" />

              <button
                type="button"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    image: '',
                  }))
                }
              >
                <X size={15} />
                Remove image
              </button>
            </div>
          )}

          <button
            type="submit"
            className="business-product-submit"
          >
            {isEditing ? (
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
                {products.length}{' '}
                {products.length === 1 ? 'listing' : 'listings'} saved
              </p>
            </div>

            <span className="business-product-count">
              {products.length}
            </span>
          </div>

          <div className="business-product-filters">
            {[
              { label: 'All', value: 'all' },
              { label: 'Products', value: 'product' },
              { label: 'Services', value: 'service' },
            ].map((filter) => (
              <button
                key={filter.value}
                type="button"
                className={
                  activeFilter === filter.value ? 'active' : ''
                }
                aria-pressed={activeFilter === filter.value}
                onClick={() => setActiveFilter(filter.value)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {filteredProducts.length > 0 ? (
            <div className="business-product-list__items">
              {filteredProducts.map((product) => (
                <article
                  className="business-product-card"
                  key={product.id}
                >
                  <div className="business-product-card__image">
                    {product.image ? (
                      <img src={product.image} alt={product.name} />
                    ) : (
                      product.type === 'product'
                        ? <Package size={24} />
                        : <Store size={24} />
                    )}
                  </div>

                  <div className="business-product-card__details">
                    <div className="business-product-card__badges">
                      <span>
                        {product.type === 'product'
                          ? 'Product'
                          : 'Service'}
                      </span>

                      <span className="business-product-draft">
                        Draft
                      </span>
                    </div>

                    <h4>{product.name}</h4>

                    <p>{product.category}</p>

                    <strong>{formatPrice(product)}</strong>

                    <small>
                      Updated{' '}
                      {new Date(product.updatedAt).toLocaleDateString(
                        'en-NG',
                        {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        }
                      )}
                    </small>
                  </div>

                  <div className="business-product-card__actions">
                    <button
                      type="button"
                      onClick={() => handleEdit(product)}
                      aria-label={`Edit ${product.name}`}
                      title="Edit listing"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(product.id)}
                      aria-label={`Delete ${product.name}`}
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
                {activeFilter === 'service' ? (
                  <Store size={26} />
                ) : (
                  <ImagePlus size={26} />
                )}
              </div>

              <h4>
                {products.length === 0
                  ? 'No listings yet'
                  : 'No listings in this category'}
              </h4>

              <p>
                {products.length === 0
                  ? 'Add your first product or service using the form.'
                  : 'Try another filter to see your saved listings.'}
              </p>

              {products.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveFilter('all')}
                >
                  Show all listings
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default BusinessProductsPage
