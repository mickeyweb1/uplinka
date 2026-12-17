
const STORAGE_KEY = 'uplinka_business_products_v1'

export function getBusinessProducts() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    const parsed = stored ? JSON.parse(stored) : []

    if (!Array.isArray(parsed)) return []

    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string'
    )
  } catch {
    return []
  }
}

export function saveBusinessProduct(product) {
  const currentProducts = getBusinessProducts()

  const alreadyExists = currentProducts.some(
    (item) => item.id === product.id
  )

  const updatedProducts = alreadyExists
    ? currentProducts.map((item) =>
        item.id === product.id ? product : item
      )
    : [product, ...currentProducts]

  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updatedProducts)
    )

    return {
      success: true,
      products: updatedProducts,
    }
  } catch {
    return {
      success: false,
      products: currentProducts,
    }
  }
}

export function deleteBusinessProduct(id) {
  const currentProducts = getBusinessProducts()

  const updatedProducts = currentProducts.filter(
    (item) => item.id !== id
  )

  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updatedProducts)
    )

    return {
      success: true,
      products: updatedProducts,
    }
  } catch {
    return {
      success: false,
      products: currentProducts,
    }
  }
}
