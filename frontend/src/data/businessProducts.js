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

export async function getBusinessProducts() {
  const result = await apiRequest("/api/products");
  return Array.isArray(result.products) ? result.products : [];
}

// UPLOAD PRODUCT IMAGE TO CLOUDINARY
export function uploadBusinessProductImage(file, onProgress = () => {}) {
  return new Promise((resolve, reject) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      reject(new Error("Choose a JPG, PNG, or WebP image."));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      reject(new Error("Image must be 5 MB or smaller."));
      return;
    }

    const uploadUrl = import.meta.env.DEV
      ? "http://localhost:5000/api/products/upload-image"
      : "/api/products/upload-image";

    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("image", file);

    xhr.open("POST", uploadUrl);
    xhr.withCredentials = true;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let result = {};
      try {
        result = JSON.parse(xhr.responseText);
      } catch {
        result = {};
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(result.message || "Unable to upload image."));
        return;
      }

      if (!result.imageUrl) {
        reject(new Error("The server did not return an image URL."));
        return;
      }

      resolve(result);
    };

    xhr.onerror = () => reject(new Error("Network error while uploading image."));
    xhr.onabort = () => reject(new Error("Image upload was cancelled."));

    xhr.send(formData);
  });
}

// CREATE OR UPDATE A LISTING
export async function saveBusinessProduct(product) {
  const isEditing = Boolean(product.id);

  // FIX: hasVariants and variants were never sent before, so options were lost on save.
const payload = {
  type: product.type,
  name: product.name,
  category: product.category,
  description: product.description,
  priceMode: product.priceMode,
  price: product.price,
  imageUrl: product.imageUrl || "",

  stockQuantity:
    product.type === "product" && !product.hasVariants
      ? Number(product.stockQuantity ?? 0)
      : 0,

  hasVariants: Boolean(product.hasVariants),
  variants: Array.isArray(product.variants)
    ? product.variants
    : [],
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

export async function deleteBusinessProduct(id) {
  await apiRequest("/api/products/" + encodeURIComponent(id), { method: "DELETE" });
  return true;
}

// PUBLISH PRODUCT
export async function publishBusinessProduct(id) {
  const result = await apiRequest(
    `/api/products/${encodeURIComponent(id)}/publish`,
    {
      method: "POST",
    }
  );

  return result.product;
}


// UNPUBLISH PRODUCT
export async function unpublishBusinessProduct(id) {
  const result = await apiRequest(
    `/api/products/${encodeURIComponent(id)}/unpublish`,
    {
      method: "POST",
    }
  );

  return result.product;
}
