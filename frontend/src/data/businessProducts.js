import { apiRequest } from "../services/api.js";

const LEGACY_STORAGE_KEY = "uplinka_business_products_v1";

// Count old browser drafts so they are not forgotten during migration.
export function getLegacyBusinessProductCount() {
  try {
    const stored = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];

    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

// GET BUSINESS LISTINGS FROM MONGODB
export async function getBusinessProducts() {
  const result = await apiRequest("/api/products");

  return Array.isArray(result.products)
    ? result.products
    : [];
}

// CREATE OR UPDATE A LISTING
export async function saveBusinessProduct(product) {
  const isEditing = Boolean(product.id);

  const payload = {
    type: product.type,
    name: product.name,
    category: product.category,
    description: product.description,
    priceMode: product.priceMode,
    price: product.price,
    imageUrl: product.imageUrl || "",
  };

  const endpoint = isEditing
    ? "/api/products/" + encodeURIComponent(product.id)
    : "/api/products";

  const result = await apiRequest(endpoint, {
    method: isEditing ? "PATCH" : "POST",
    body: JSON.stringify(payload),
  });

  return result.product;
}

// DELETE A LISTING
export async function deleteBusinessProduct(id) {
  await apiRequest(
    "/api/products/" + encodeURIComponent(id),
    {
      method: "DELETE",
    }
  );

  return true;
}
