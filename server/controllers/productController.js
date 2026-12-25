import mongoose from "mongoose";
import Product from "../models/Product.js";
import { getCloudinary } from "../config/cloudinary.js";
import SellerApplication from "../models/SellerApplication.js";
import Checkout from "../models/Checkout.js";

const cleanText = (value, maxLength = 200) => {
  if (typeof value !== "string") return "";

  return value.trim().slice(0, maxLength);
};

const serializeProduct = (product) => ({
  id: product._id.toString(),
  type: product.type,
  name: product.name,
  category: product.category,
  description: product.description,
  priceMode: product.priceMode,
  price: product.price,
  imageUrl: product.imageUrl || "",
  status: product.status,
  stockQuantity: product.stockQuantity ?? 0,
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
  hasVariants: Boolean(product.hasVariants),
variants: (product.variants || []).map((variant) => ({
  id: variant._id?.toString(),
  attributes: variant.attributes || [],
  quantity: variant.quantity,
  imageUrl: variant.imageUrl || "",
})),
});

const hasValidImageSignature = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return false;
  }

  const isJpeg =
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const isPng = buffer
    .subarray(0, 8)
    .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

  const isWebp =
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP";

  return isJpeg || isPng || isWebp;
};

// UPLOAD PRODUCT IMAGE TO CLOUDINARY
export const uploadProductImage = async (req, res) => {
  try {
    if (!hasValidImageSignature(req.file?.buffer)) {
      return res.status(400).json({
        success: false,
        message: "The selected file is not a valid supported image.",
      });
    }

    const cloudinary = getCloudinary();

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `uplinka/products/${req.workspace._id}`,
          resource_type: "image",
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
          transformation: [
            {
              width: 1600,
              height: 1600,
              crop: "limit",
              quality: "auto",
              fetch_format: "auto",
            },
          ],
        },
        (error, uploadedImage) => {
          if (error) {
            reject(error);
          } else {
            resolve(uploadedImage);
          }
        }
      );

      stream.end(req.file.buffer);
    });

    if (!result?.secure_url) {
      throw new Error("Cloudinary did not return an image URL.");
    }

    return res.status(201).json({
      success: true,
      message: "Image uploaded successfully.",
      imageUrl: result.secure_url,
      publicId: result.public_id,
    });
  } catch (error) {
    console.error("Product image upload failed:", error.message);

    return res.status(502).json({
      success: false,
      message: "Image upload failed. Please try again.",
    });
  }
};

const validateProductInput = (body = {}) => {
  const input =
    body && typeof body === "object" ? body : {};

  const type = cleanText(input.type, 20);
  const name = cleanText(input.name, 90);
  const category = cleanText(input.category, 60);
  const description = cleanText(input.description, 1000);
  const priceMode = cleanText(input.priceMode, 20);
  const imageUrl = cleanText(input.imageUrl, 1000);

  if (!["product", "service"].includes(type)) {
    return { error: "Choose a valid listing type." };
  }

  if (!name) {
    return { error: "Please provide a listing name." };
  }

  if (!category) {
    return { error: "Please provide a category." };
  }

  if (!description) {
    return { error: "Please provide a description." };
  }

  if (!["fixed", "quote"].includes(priceMode)) {
    return { error: "Choose a valid pricing option." };
  }

  let price = null;

  if (priceMode === "fixed") {
    price = Number(input.price);

    if (
      input.price === "" ||
      input.price === null ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      return {
        error: "Enter a valid price greater than zero.",
      };
    }
  }

  if (imageUrl) {
    try {
      const parsedUrl = new URL(imageUrl);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        return { error: "The image URL must use HTTP or HTTPS." };
      }
    } catch {
      return { error: "Please provide a valid image URL." };
    }
  }
  const hasVariants = input.hasVariants === true;
  let stockQuantity = 0;

if (type === "product" && !hasVariants) {
  stockQuantity = Number(input.stockQuantity);

  if (
    input.stockQuantity === "" ||
    input.stockQuantity === null ||
    input.stockQuantity === undefined ||
    !Number.isInteger(stockQuantity) ||
    stockQuantity < 0
  ) {
    return {
      error: "Enter a valid whole-number stock quantity.",
    };
  }
}

let variants = [];

if (hasVariants) {
  if (!Array.isArray(input.variants) || input.variants.length === 0) {
    return { error: "Add at least one product variation." };
  }

  if (input.variants.length > 100) {
    return { error: "You can add a maximum of 100 variations." };
  }


  const combinations = new Set();

  for (const variant of input.variants) {
    const stockEntry =
      variant && typeof variant === "object" ? variant : {};

    // Options are optional. A stock entry can contain quantity only.
    const rawAttributes = Array.isArray(stockEntry.attributes)
      ? stockEntry.attributes
      : [];

    if (rawAttributes.length > 5) {
      return {
        error: "Each variation can have a maximum of 5 options.",
      };
    }

    const attributes = [];

    for (const attribute of rawAttributes) {
      const name = cleanText(attribute?.name, 40);
      const value = cleanText(attribute?.value, 60);

      // Ignore completely empty option rows.
      if (!name && !value) continue;

      // If one field is entered, the other is required.
      if (!name || !value) {
        return {
          error: "Enter both the option name and value, or leave both empty.",
        };
      }

      attributes.push({ name, value });
    }

    const names = attributes.map((item) =>
      item.name.toLowerCase()
    );

    if (new Set(names).size !== names.length) {
      return {
        error: "An option name cannot be repeated in one variation.",
      };
    }

    // Check duplicates only when options have been supplied.
    if (attributes.length > 0) {
      const combination = attributes
        .map(
          (item) =>
            `${item.name.toLowerCase()}:${item.value.toLowerCase()}`
        )
        .sort()
        .join("|");

      if (combinations.has(combination)) {
        return {
          error: "You have entered the same variation more than once.",
        };
      }

      combinations.add(combination);
    }

    const quantity = Number(stockEntry.quantity);

    if (
      stockEntry.quantity === "" ||
      stockEntry.quantity === null ||
      stockEntry.quantity === undefined ||
      !Number.isInteger(quantity) ||
      quantity < 0
    ) {
      return {
        error: "Quantity must be a whole number of zero or more.",
      };
    }

    const variantImageUrl = cleanText(stockEntry.imageUrl, 1000);

    if (variantImageUrl) {
      try {
        const parsed = new URL(variantImageUrl);

        if (!["http:", "https:"].includes(parsed.protocol)) {
          return {
            error: "Variation image must use HTTP or HTTPS.",
          };
        }
      } catch {
        return {
          error: "Please provide a valid variation image URL.",
        };
      }
    }

    variants.push({
      attributes,
      quantity,
      imageUrl: variantImageUrl,
    });
  }

}

  return {
    data: {
      type,
      name,
      category,
      description,
      priceMode,
      price,
      stockQuantity:
  type === "product" && !hasVariants
    ? stockQuantity
    : 0,
      imageUrl,
      hasVariants,
variants: hasVariants ? variants : [],
    },
  };
};

// GET ALL LISTINGS BELONGING TO THE LOGGED-IN BUSINESS
export const getMyProducts = async (req, res) => {
  try {
    const products = await Product.find({
  owner: req.user._id,
  workspace: req.workspace._id,
})
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      products: products.map(serializeProduct),
    });
  } catch (error) {
    console.error("Get products error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your listings.",
    });
  }
};

// CREATE A PRODUCT OR SERVICE
export const createProduct = async (req, res) => {
  try {
    const validation = validateProductInput(req.body);

    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const product = await Product.create({
  owner: req.user._id,
  workspace: req.workspace._id,
  ...validation.data,
  status: "draft",
});

    return res.status(201).json({
      success: true,
      message: "Your listing has been saved as a draft.",
      product: serializeProduct(product),
    });
  } catch (error) {
    console.error("Create product error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to save your listing.",
    });
  }
};

// UPDATE AN EXISTING DRAFT
export const updateProduct = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid listing ID.",
      });
    }

    const validation = validateProductInput(req.body);

    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

const product = await Product.findOne({
  _id: req.params.productId,
  owner: req.user._id,
  workspace: req.workspace._id,
  status: "draft",
});

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Draft listing not found.",
      });
    }

    const hasActiveReservation = await Checkout.exists({
  status: "pending",
  inventoryState: "reserved",
  "inventoryReservations.product": product._id,
});

if (hasActiveReservation) {
  return res.status(409).json({
    success: false,
    message:
      "This listing has stock reserved for an active checkout. Try again after the payment is resolved.",
  });
}

    Object.assign(product, validation.data);

    await product.save();

    return res.status(200).json({
      success: true,
      message: "Your draft has been updated.",
      product: serializeProduct(product),
    });
  } catch (error) {
    console.error("Update product error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update your listing.",
    });
  }
};

// DELETE AN EXISTING DRAFT
export const deleteProduct = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid listing ID.",
      });
    }

    const hasActiveReservation = await Checkout.exists({
  status: "pending",
  inventoryState: "reserved",
  "inventoryReservations.product": req.params.productId,
});

if (hasActiveReservation) {
  return res.status(409).json({
    success: false,
    message:
      "This listing cannot be deleted while a checkout has reserved its stock.",
  });
}

    const product = await Product.findOneAndDelete({
  _id: req.params.productId,
  owner: req.user._id,
  workspace: req.workspace._id,
  status: "draft",
});

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Draft listing not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Your draft listing has been deleted.",
    });
  } catch (error) {
    console.error("Delete product error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete your listing.",
    });
  }
};

// CHECK WHETHER USER CAN MANAGE THE BUSINESS WORKSPACE
const canManageWorkspace = (workspace, userId) => {
  const id = userId.toString();

  if (workspace.owner.toString() === id) {
    return true;
  }

  const membership = workspace.members.find(
    (member) => member.user.toString() === id
  );

  return ["owner", "admin"].includes(membership?.role);
};


// PUBLISH PRODUCT
export const publishProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (!canManageWorkspace(req.workspace, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You cannot publish products for this workspace.",
      });
    }

    // Seller verification is required before publishing.
    const application = await SellerApplication.findOne({
      workspace: req.workspace._id,
    })
      .select("status")
      .lean();

    if (application?.status !== "approved") {
      return res.status(403).json({
        success: false,
        message: "Your business must be verified before publishing products.",
      });
    }

    const product = await Product.findOne({
      _id: productId,
      owner: req.user._id,
      workspace: req.workspace._id,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    if (product.status === "published") {
      return res.status(200).json({
        success: true,
        message: "This product is already published.",
        product: serializeProduct(product),
      });
    }

    if (product.status !== "draft") {
      return res.status(409).json({
        success: false,
        message: "Only draft products can be published.",
      });
    }

    product.status = "published";

    await product.save();

    return res.status(200).json({
      success: true,
      message: "Your product has been published.",
      product: serializeProduct(product),
    });

  } catch (error) {
    console.error("Publish product error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to publish this product.",
    });
  }
};


// UNPUBLISH PRODUCT
export const unpublishProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (!canManageWorkspace(req.workspace, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You cannot manage products for this workspace.",
      });
    }

    const product = await Product.findOne({
      _id: productId,
      owner: req.user._id,
      workspace: req.workspace._id,
      status: "published",
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Published product not found.",
      });
    }

    product.status = "draft";

    await product.save();

    return res.status(200).json({
      success: true,
      message: "Your product has been unpublished.",
      product: serializeProduct(product),
    });

  } catch (error) {
    console.error("Unpublish product error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to unpublish this product.",
    });
  }
};


// BUYER REQUESTS ORDER CANCELLATION
export const requestOrderCancellation = async (req, res) => {
  try {
    const { orderId } = req.params;
    const reason = cleanText(req.body?.reason, 300);

    if (!mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: "Please provide a cancellation reason.",
      });
    }

    const order = await Order.findOne({
      _id: orderId,
      buyer: req.user._id,
      paymentStatus: "paid",
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Paid order not found.",
      });
    }

    if (
      ["shipped", "delivered", "cancelled"].includes(order.status)
    ) {
      return res.status(409).json({
        success: false,
        message: "This order can no longer be cancelled.",
      });
    }

    if (order.cancellationStatus !== "none") {
      return res.status(409).json({
        success: false,
        message: "A cancellation request already exists.",
      });
    }

    order.cancellationStatus = "requested";
    order.cancellationReason = reason;
    order.cancellationRequestedAt = new Date();

    await order.save();

    const workspace = await Workspace.findById(
      order.sellerWorkspace
    )
      .select("owner members")
      .lean();

    const recipients = new Set();

    if (workspace?.owner) {
      recipients.add(workspace.owner.toString());
    }

    for (const member of workspace?.members || []) {
      if (
        ["owner", "admin"].includes(member.role) &&
        member.user
      ) {
        recipients.add(member.user.toString());
      }
    }

    for (const recipientId of recipients) {
      await createNotificationOnce({
        recipient: recipientId,
        workspace: order.sellerWorkspace,
        order: order._id,
        type: "order_cancel_request",
        title: "Cancellation requested",
        message: `The buyer requested cancellation of order ${order.orderNumber}.`,
        href: "/dashboard/business/orders",
        dedupeKey: `cancel-request:${order._id}:${recipientId}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Your cancellation request has been sent to the seller.",
    });
  } catch (error) {
    console.error("Order cancellation request error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to submit your cancellation request.",
    });
  }
};

