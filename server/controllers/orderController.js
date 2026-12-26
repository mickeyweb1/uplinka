import mongoose from "mongoose";
import { randomUUID, createHmac, timingSafeEqual } from "node:crypto";

import Checkout from "../models/Checkout.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Notification from "../models/Notification.js";
import Workspace from "../models/Workspace.js";
import SellerApplication from "../models/SellerApplication.js";
import { emitNotificationToUser } from "../realtime/socketServer.js";

const cleanText = (value, maxLength = 300) => {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
};

function getPaystackSecret() {
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim();

  // This first release deliberately refuses live keys.
  if (!secret || !secret.startsWith("sk_test_")) {
    throw new Error(
      "Paystack test mode is not configured. Add a test secret key to the server environment."
    );
  }

  return secret;
}

function getPaystackCallbackUrl() {
  if (process.env.PAYSTACK_CALLBACK_URL) {
    return process.env.PAYSTACK_CALLBACK_URL;
  }

  const frontendUrl =
    process.env.FRONTEND_URL ||
    process.env.FRONTEND_URLS?.split(",")[0] ||
    "http://localhost:5173";

  return new URL("/checkout/verify", frontendUrl).toString();
}

async function paystackRequest(path, options = {}) {
  const secret = getPaystackSecret();

  const response = await fetch(`https://api.paystack.co${path}`, {
    method: options.method || "GET",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || !result.status) {
    const error = new Error(
      result.message || "Paystack could not process the request."
    );

    error.paystackHttpStatus = response.status;

    error.paystackApiRejected =
      (response.status >= 400 && response.status < 500) ||
      (response.ok && result.status === false);

    throw error;
  }

  return result;
}

function serializeOrder(order) {
  return {
    id: order._id.toString(),
    orderNumber: order.orderNumber,

    sellerName: order.sellerName,
    buyerName: order.buyerName,
    buyerEmail: order.buyerEmail,

    items: order.items,
    delivery: order.delivery,

    subtotalKobo: order.subtotalKobo,
    deliveryFeeKobo: order.deliveryFeeKobo,
    totalKobo: order.totalKobo,
    currency: order.currency,

    paymentStatus: order.paymentStatus,
    status: order.status,

    sellerContactPhone:
      order.sellerContactPhone ||
      order.sellerWorkspace?.businessProfile?.phone ||
      order.sellerWorkspace?.businessProfile?.whatsappNumber ||
      order.sellerWorkspace?.phone ||
      "",

    // Cancellation information
    cancellationStatus: order.cancellationStatus || "none",
    cancellationReason: order.cancellationReason || "",
    cancellationRequestedAt: order.cancellationRequestedAt || null,
    cancellationReviewedAt: order.cancellationReviewedAt || null,
    cancellationReviewNote: order.cancellationReviewNote || "",

    // Refund information
    refundStatus: order.refundStatus || "not_requested",
    refundAmountKobo: order.refundAmountKobo || 0,
    refundFailureReason: order.refundFailureReason || "",
    refundedAt: order.refundedAt || null,

    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

// CREATE A NOTIFICATION ONCE AND DELIVER IT LIVE
async function createNotificationOnce(data) {
  try {
    const result = await Notification.updateOne(
      { dedupeKey: data.dedupeKey },
      {
        $setOnInsert: data,
      },
      { upsert: true }
    );

    // Only emit when a new notification was actually inserted.
    // Repeated Paystack callbacks won't send duplicate events.
    if (result.upsertedCount > 0) {
      const notification = await Notification.findOne({
        dedupeKey: data.dedupeKey,
      }).lean();

      if (notification) {
        emitNotificationToUser(
          notification.recipient.toString(),
          {
            id: notification._id.toString(),
            type: notification.type,
            title: notification.title,
            message: notification.message,
            href: notification.href,
            readAt: notification.readAt,
            createdAt: notification.createdAt,
          }
        );
      }
    }
  } catch (error) {
    // Never undo a successful payment or order update
    // because a notification could not be delivered.
    if (error.code !== 11000) {
      console.error(
        "Notification creation error:",
        error.message
      );
    }
  }
}

// NOTIFY SELLER MANAGERS AFTER PAYMENT
async function notifySellersOfPaidCheckout(checkoutId) {
  try {
    const orders = await Order.find({
      checkout: checkoutId,
      paymentStatus: "paid",
    })
      .populate("sellerWorkspace", "owner members")
      .lean();

    for (const order of orders) {
      const workspace = order.sellerWorkspace;

      if (!workspace?._id) continue;

      const recipients = new Set();

      if (workspace.owner) {
        recipients.add(workspace.owner.toString());
      }

      for (const member of workspace.members || []) {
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
          workspace: workspace._id,
          order: order._id,
          type: "order_paid",
          title: "New paid order",
          message: `A customer has paid for order ${order.orderNumber}.`,
          href: "/dashboard/business/orders",
          dedupeKey: `paid-order:${order._id}:${recipientId}`,
        });
      }
    }
  } catch (error) {
    console.error(
      "Seller payment notification error:",
      error.message
    );
  }
}

// RESERVE INVENTORY ATOMICALLY
async function reserveInventoryItem(reservation, session) {
  const quantity = reservation.quantity;

  let result;

  if (reservation.variantId) {
    const variantId = new mongoose.Types.ObjectId(
      reservation.variantId
    );

    result = await Product.updateOne(
      {
        _id: reservation.product,
        type: "product",
        status: "published",
        hasVariants: true,
        variants: {
          $elemMatch: {
            _id: variantId,
            quantity: { $gte: quantity },
          },
        },
      },
      {
        $inc: {
          "variants.$.quantity": -quantity,
        },
      },
      { session }
    );
  } else {
    result = await Product.updateOne(
      {
        _id: reservation.product,
        type: "product",
        status: "published",
        hasVariants: false,
        stockQuantity: { $gte: quantity },
      },
      {
        $inc: {
          stockQuantity: -quantity,
        },
      },
      { session }
    );
  }

  if (result.modifiedCount !== 1) {
    throw new Error(
      "Stock changed during checkout. Please refresh your cart and try again."
    );
  }
}


// RESTORE INVENTORY AFTER CONFIRMED PAYMENT FAILURE
async function restoreInventoryItem(reservation, session) {
  const quantity = reservation.quantity;

  let result;

  if (reservation.variantId) {
    const variantId = new mongoose.Types.ObjectId(
      reservation.variantId
    );

    result = await Product.updateOne(
      {
        _id: reservation.product,
        type: "product",
        hasVariants: true,
        "variants._id": variantId,
      },
      {
        $inc: {
          "variants.$.quantity": quantity,
        },
      },
      { session }
    );
  } else {
    result = await Product.updateOne(
      {
        _id: reservation.product,
        type: "product",
        hasVariants: false,
      },
      {
        $inc: {
          stockQuantity: quantity,
        },
      },
      { session }
    );
  }

  if (result.modifiedCount !== 1) {
    throw new Error(
      "Unable to restore reserved inventory. Manual reconciliation is required."
    );
  }
}


// MARK A CHECKOUT AS PAID
async function markCheckoutPaid(checkout, paymentData) {
  if (
    paymentData?.status !== "success" ||
    paymentData.reference !== checkout.reference ||
    Number(paymentData.amount) !== checkout.amountKobo ||
    paymentData.currency !== checkout.currency
  ) {
    return false;
  }

  const session = await mongoose.startSession();
  let markedPaid = false;

  try {
    await session.withTransaction(async () => {
      const current = await Checkout.findById(
        checkout._id
      ).session(session);

      if (!current) return;

      if (
        current.status === "paid" &&
        current.inventoryState === "committed"
      ) {
        markedPaid = true;
      } else {
        if (
          current.status !== "pending" ||
          current.inventoryState !== "reserved"
        ) {
          return;
        }

        current.status = "paid";
        current.inventoryState = "committed";

        current.paidAt = paymentData.paid_at
          ? new Date(paymentData.paid_at)
          : new Date();

        current.paystackTransactionId =
          Number.isFinite(Number(paymentData.id))
            ? Number(paymentData.id)
            : null;

        await current.save({ session });

        markedPaid = true;
      }

      if (markedPaid) {
        await Order.updateMany(
          {
            checkout: current._id,
            paymentStatus: { $ne: "paid" },
          },
          {
            $set: {
              paymentStatus: "paid",
              status: "awaiting_seller_confirmation",
            },
          },
          { session }
        );
      }
    });
  } finally {
    await session.endSession();
  }

  // Send seller alerts after the payment transaction succeeds.
  // The dedupe key prevents duplicate alerts from repeated callbacks.
  if (markedPaid) {
    await notifySellersOfPaidCheckout(checkout._id);
  }

  return markedPaid;
}


// MARK A CHECKOUT AS FAILED AND RELEASE ITS STOCK
async function markCheckoutFailed(
  checkout,
  reason = "Payment was not completed."
) {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const current = await Checkout.findById(
        checkout._id
      ).session(session);

      if (!current) return;

      // Never release stock from a paid checkout.
      if (
        current.status === "paid" ||
        current.inventoryState === "committed"
      ) {
        return;
      }

      // Restore only once.
      if (current.inventoryState === "reserved") {
        for (const reservation of current.inventoryReservations) {
          await restoreInventoryItem(reservation, session);
        }
      } else if (current.inventoryState === "released") {
        return;
      }

      current.status = "failed";
      current.inventoryState = "released";
      current.releasedAt = new Date();
      current.releaseReason = reason;

      await current.save({ session });

      await Order.updateMany(
        {
          checkout: current._id,
          paymentStatus: "pending",
        },
        {
          $set: {
            paymentStatus: "failed",
          },
        },
        { session }
      );
    });
  } finally {
    await session.endSession();
  }
}

// INITIALIZE A CHECKOUT
export const initializeCheckout = async (req, res) => {
  let checkout = null;

  try {
    const inputItems = req.body?.items;

    if (
      !Array.isArray(inputItems) ||
      inputItems.length < 1 ||
      inputItems.length > 30
    ) {
      return res.status(400).json({
        success: false,
        message: "Your cart must contain between 1 and 30 items.",
      });
    }

    const deliveryInput = req.body?.delivery || {};

    const delivery = {
      recipientName: cleanText(deliveryInput.recipientName, 100),
      phone: cleanText(deliveryInput.phone, 30),
      address: cleanText(deliveryInput.address, 300),
      contactPhone: cleanText(deliveryInput.contactPhone, 30),
      city: cleanText(deliveryInput.city, 80),
      state: cleanText(deliveryInput.state, 80),
      note: cleanText(deliveryInput.note, 500),
    };

    if (
      !delivery.recipientName ||
      !delivery.phone ||
      !delivery.address ||
      !delivery.city ||
      !delivery.state
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete all required delivery details.",
      });
    }

    // Validate and merge duplicate cart entries.
    const normalizedMap = new Map();

    for (const item of inputItems) {
      const productId = cleanText(item?.productId, 40);
      const variantId = cleanText(item?.variantId, 40);
      const quantity = Number(item?.quantity);

      if (
        !mongoose.isValidObjectId(productId) ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 20
      ) {
        return res.status(400).json({
          success: false,
          message: "One of the cart items is invalid.",
        });
      }

      if (variantId && !mongoose.isValidObjectId(variantId)) {
        return res.status(400).json({
          success: false,
          message: "A product variation is invalid.",
        });
      }

      const key = `${productId}:${variantId}`;

      const current = normalizedMap.get(key) || {
        productId,
        variantId,
        quantity: 0,
      };

      current.quantity += quantity;

      if (current.quantity > 20) {
        return res.status(400).json({
          success: false,
          message: "Maximum quantity per listing is 20.",
        });
      }

      normalizedMap.set(key, current);
    }

    const cartItems = [...normalizedMap.values()];
    const productIds = [
      ...new Set(cartItems.map((item) => item.productId)),
    ];

    // Only verified, active business workspaces are eligible.
    const approvedWorkspaceIds = await SellerApplication.distinct(
      "workspace",
      { status: "approved" }
    );

    const workspaces = await Workspace.find({
      _id: { $in: approvedWorkspaceIds },
      type: "business",
      isActive: true,
    })
     .select("name storeSlug businessProfile phone")
      .lean();

    const workspaceMap = new Map(
      workspaces.map((workspace) => [
        workspace._id.toString(),
        workspace,
      ])
    );

    const activeWorkspaceIds = workspaces.map(
      (workspace) => workspace._id
    );

    // Prices and seller details are always read from MongoDB.
    // Never accept prices supplied by the browser.
    const products = await Product.find({
      _id: { $in: productIds },
      workspace: { $in: activeWorkspaceIds },
      status: "published",
    }).lean();

    const productMap = new Map(
      products.map((product) => [product._id.toString(), product])
    );

    if (products.length !== productIds.length) {
      return res.status(409).json({
        success: false,
        message: "Some cart listings are no longer available.",
      });
    }

    const sellerGroups = new Map();
const inventoryReservations = [];

    for (const cartItem of cartItems) {
      const product = productMap.get(cartItem.productId);

      if (!product) {
        return res.status(409).json({
          success: false,
          message: "A cart listing is no longer available.",
        });
      }

      if (product.priceMode !== "fixed") {
        return res.status(400).json({
          success: false,
          message: `${product.name} requires a price quotation and cannot be checked out yet.`,
        });
      }

      const price = Number(product.price);
      const unitPriceKobo = Math.round(price * 100);

      if (
        !Number.isFinite(price) ||
        price <= 0 ||
        !Number.isSafeInteger(unitPriceKobo) ||
        unitPriceKobo < 1
      ) {
        return res.status(400).json({
          success: false,
          message: `The price for ${product.name} is invalid.`,
        });
      }

      let selectedVariant = null;
      let variantLabel = "";

      if (product.hasVariants) {
        if (!cartItem.variantId) {
          return res.status(400).json({
            success: false,
            message: `Choose an option for ${product.name}.`,
          });
        }

        selectedVariant = (product.variants || []).find(
          (variant) =>
            variant._id?.toString() === cartItem.variantId
        );

        if (!selectedVariant) {
          return res.status(409).json({
            success: false,
            message: `The selected option for ${product.name} is unavailable.`,
          });
        }

        if (Number(selectedVariant.quantity) < cartItem.quantity) {
          return res.status(409).json({
            success: false,
            message: `There is not enough stock for ${product.name}.`,
          });
        }

        variantLabel = (selectedVariant.attributes || [])
          .map((attribute) => `${attribute.name}: ${attribute.value}`)
          .join(" · ");
      } else if (cartItem.variantId) {
        return res.status(400).json({
          success: false,
          message: `Remove the invalid option selected for ${product.name}.`,
        });
      }else if (product.type === "product") {
  const availableQuantity = Number(
    product.stockQuantity ?? 0
  );

  if (
    !Number.isInteger(availableQuantity) ||
    availableQuantity < cartItem.quantity
  ) {
    return res.status(409).json({
      success: false,
      message: `Not enough stock available for ${product.name}.`,
    });
  }
}

// Only physical products require inventory reservations.
// Services do not have stock.
if (product.type === "product") {
  inventoryReservations.push({
    product: product._id,
    variantId: selectedVariant?._id?.toString() || "",
    quantity: cartItem.quantity,
  });
}
      const workspaceId = product.workspace.toString();
      const workspace = workspaceMap.get(workspaceId);

      if (!workspace) {
        return res.status(409).json({
          success: false,
          message: "A seller is no longer available.",
        });
      }

      const lineTotalKobo = unitPriceKobo * cartItem.quantity;

      if (!Number.isSafeInteger(lineTotalKobo)) {
        return res.status(400).json({
          success: false,
          message: "The cart total is too large.",
        });
      }

      const group = sellerGroups.get(workspaceId) || {
        workspace,
        items: [],
        subtotalKobo: 0,
      };

      group.items.push({
        product: product._id,
        variantId: cartItem.variantId || "",
        productName: product.name,
        productType: product.type,
        imageUrl:
          selectedVariant?.imageUrl ||
          product.imageUrl ||
          "",
        variantLabel,
        quantity: cartItem.quantity,
        unitPriceKobo,
        lineTotalKobo,
      });

      group.subtotalKobo += lineTotalKobo;

      sellerGroups.set(workspaceId, group);
    }

    const groups = [...sellerGroups.values()];

    const amountKobo = groups.reduce(
      (total, group) => total + group.subtotalKobo,
      0
    );

    if (!Number.isSafeInteger(amountKobo) || amountKobo < 1) {
      return res.status(400).json({
        success: false,
        message: "The checkout total is invalid.",
      });
    }

 const checkoutReference = `UPL-${randomUUID()}`;
let orders = [];

const session = await mongoose.startSession();

try {
  await session.withTransaction(async () => {
    // Create the checkout and its reservation records.
    const [createdCheckout] = await Checkout.create(
      [
        {
          buyer: req.user._id,
          buyerWorkspace: req.workspace._id,
          reference: checkoutReference,
          amountKobo,
          currency: "NGN",
          status: "pending",

          inventoryState: "reserved",
          inventoryReservations,

          // Reconcile unresolved payments after 30 minutes.
          reconcileAfter: new Date(
            Date.now() + 30 * 60 * 1000
          ),
        },
      ],
      { session }
    );

    checkout = createdCheckout;

    // Reserve every product atomically.
    // If any reservation fails, the whole transaction rolls back.
    for (const reservation of inventoryReservations) {
      await reserveInventoryItem(reservation, session);
    }

    const orderDocuments = groups.map((group) => ({
      checkout: checkout._id,
      orderNumber: `UPL-ORD-${randomUUID()}`,

      buyer: req.user._id,
      buyerWorkspace: req.workspace._id,
      sellerContactPhone:
  group.workspace.businessProfile?.phone ||
  group.workspace.businessProfile?.whatsappNumber ||
  group.workspace.phone ||
  "",

      sellerWorkspace: group.workspace._id,

      sellerName:
        group.workspace.businessProfile?.businessName ||
        group.workspace.name,

      buyerName: delivery.recipientName,
      buyerEmail: req.user.email,

      items: group.items,
      delivery,

      subtotalKobo: group.subtotalKobo,
      deliveryFeeKobo: 0,
      totalKobo: group.subtotalKobo,

      currency: "NGN",
      paymentStatus: "pending",
      status: "awaiting_payment",
    }));

    orders = await Order.insertMany(orderDocuments, {
      session,
    });

    checkout.orders = orders.map((order) => order._id);

    await checkout.save({ session });
  });
} finally {
  await session.endSession();
}

    const payment = await paystackRequest(
      "/transaction/initialize",
      {
        method: "POST",
        body: {
          email: req.user.email,
          amount: String(amountKobo),
          currency: "NGN",
          reference: checkout.reference,
          callback_url: getPaystackCallbackUrl(),
          metadata: {
            source: "uplinka-marketplace",
            checkoutId: checkout._id.toString(),
            orderCount: orders.length,
          },
        },
      }
    );

    const authorizationUrl = payment.data?.authorization_url;
    const accessCode = payment.data?.access_code;

    if (!authorizationUrl || !accessCode) {
      throw new Error("Paystack did not return a checkout URL.");
    }

    checkout.authorizationUrl = authorizationUrl;
    checkout.accessCode = accessCode;

    await checkout.save();

    return res.status(201).json({
      success: true,
      message: "Checkout initialized.",
      authorizationUrl,
      reference: checkout.reference,
      amountKobo,
      orders: orders.map((order) => ({
        orderNumber: order.orderNumber,
        sellerName: order.sellerName,
      })),
    });
  } catch (error) {
    console.error("Initialize checkout error:", error.message);


const isConfigError = error.message.includes(
  "Paystack test mode is not configured"
);

if (
  checkout &&
  (isConfigError || error.paystackApiRejected)
) {
  await markCheckoutFailed(
    checkout,
    isConfigError
      ? "Paystack test configuration is unavailable."
      : "Paystack rejected transaction initialization."
  ).catch((releaseError) => {
    console.error(
      "Inventory release error:",
      releaseError.message
    );
  });
}

    return res.status(isConfigError ? 503 : 502).json({
      success: false,
      message: isConfigError
        ? error.message
        : "Unable to start checkout. Please try again.",
    });
  }
};

// VERIFY A CHECKOUT AFTER PAYSTACK REDIRECT
export const verifyCheckout = async (req, res) => {
  try {
    const reference = cleanText(req.body?.reference, 100);

    if (!reference) {
      return res.status(400).json({
        success: false,
        message: "Payment reference is required.",
      });
    }

    const checkout = await Checkout.findOne({
  reference,
  buyer: req.user._id,
});

    if (!checkout) {
      return res.status(404).json({
        success: false,
        message: "Checkout not found.",
      });
    }

    if (checkout.status === "paid") {
      const orders = await Order.find({
        checkout: checkout._id,
      }).sort({ createdAt: 1 });

      return res.status(200).json({
        success: true,
        paymentStatus: "success",
        orders: orders.map(serializeOrder),
      });
    }

    const result = await paystackRequest(
      `/transaction/verify/${encodeURIComponent(reference)}`
    );

    const paymentData = result.data;

    if (
      paymentData.reference !== checkout.reference ||
      Number(paymentData.amount) !== checkout.amountKobo ||
      paymentData.currency !== checkout.currency
    ) {
      return res.status(409).json({
        success: false,
        message: "Payment details did not match this checkout.",
      });
    }

    if (paymentData.status === "success") {
      const markedPaid = await markCheckoutPaid(
        checkout,
        paymentData
      );

      if (!markedPaid) {
        return res.status(409).json({
          success: false,
          message: "Payment verification did not match the order.",
        });
      }

      const orders = await Order.find({
        checkout: checkout._id,
      }).sort({ createdAt: 1 });

      return res.status(200).json({
        success: true,
        paymentStatus: "success",
        orders: orders.map(serializeOrder),
      });
    }

    if (["failed", "abandoned"].includes(paymentData.status)) {
      await markCheckoutFailed(checkout);

      return res.status(200).json({
        success: false,
        paymentStatus: paymentData.status,
        message: "The payment was not completed.",
      });
    }

    return res.status(202).json({
      success: false,
      paymentStatus: paymentData.status,
      message: "Payment is still being processed.",
    });
  } catch (error) {
    console.error("Verify checkout error:", error.message);

    const isConfigError =
      error.message.includes("Paystack test mode is not configured");

    return res.status(isConfigError ? 503 : 502).json({
      success: false,
      message: isConfigError
        ? error.message
        : "Unable to verify this payment right now.",
    });
  }
};

// PAYSTACK WEBHOOK SIGNATURE VALIDATION
function verifyWebhookSignature(req) {
  const rawBody = req.rawBody;

  if (!Buffer.isBuffer(rawBody)) return false;

  const modernHeader = req.get("paystack-signature");
  const webhookSecret = process.env.PAYSTACK_WEBHOOK_SECRET;

  if (modernHeader && webhookSecret) {
    let timestamp = null;
    const signatures = [];

    for (const part of modernHeader.split(",")) {
      const separator = part.indexOf("=");

      if (separator === -1) continue;

      const key = part.slice(0, separator).trim();
      const value = part.slice(separator + 1).trim();

      if (key === "t") {
        if (timestamp !== null || !/^\d+$/.test(value)) {
          return false;
        }

        timestamp = Number(value);
      }

      if (key === "v1") {
        const separatorIndex = value.indexOf(":");

        if (separatorIndex !== -1) {
          signatures.push(value.slice(separatorIndex + 1));
        }
      }
    }

    if (
      timestamp === null ||
      Math.abs(Date.now() / 1000 - timestamp) > 300 ||
      signatures.length === 0
    ) {
      return false;
    }

    const expected = createHmac("sha512", webhookSecret)
      .update(`${timestamp}.`)
      .update(rawBody)
      .digest();

    return signatures.some((signature) => {
      if (!/^[0-9a-f]{128}$/.test(signature)) {
        return false;
      }

      return timingSafeEqual(
        expected,
        Buffer.from(signature, "hex")
      );
    });
  }

  // Compatibility with the older Paystack signature header.
  const legacyHeader = req.get("x-paystack-signature");

  if (legacyHeader) {
    const secret = process.env.PAYSTACK_SECRET_KEY;

    if (!secret || !/^[0-9a-f]{128}$/.test(legacyHeader)) {
      return false;
    }

    const expected = createHmac("sha512", secret)
      .update(rawBody)
      .digest();

    return timingSafeEqual(
      expected,
      Buffer.from(legacyHeader, "hex")
    );
  }

  return false;
}


// NOTIFY BUYER AND SELLER ABOUT REFUND STATUS
async function notifyRefundOrderParties(order, eventName) {
  const messages = {
    "refund.needs-attention": {
      title: "Refund needs attention",
      message: `The refund for order ${order.orderNumber} needs additional attention before it can continue.`,
    },
    "refund.failed": {
      title: "Refund failed",
      message: `The refund for order ${order.orderNumber} could not be completed. The cancellation request is open for the seller to review again.`,
    },
    "refund.processed": {
      title: "Refund processed",
      message: `Paystack has marked the refund for order ${order.orderNumber} as processed. Your bank may take additional time to reflect the funds.`,
    },
  };

  const notification = messages[eventName];

  if (!notification) return;

  await createNotificationOnce({
    recipient: order.buyer,
    workspace: null,
    order: order._id,
    type: "order_refund",
    title: notification.title,
    message: notification.message,
    href: "/dashboard/individual/orders",
    dedupeKey: `refund-webhook:${order._id}:${eventName}:buyer`,
  });

  const workspace = await Workspace.findById(order.sellerWorkspace)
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
      type: "order_refund",
      title: notification.title,
      message: notification.message,
      href: "/dashboard/business/orders",
      dedupeKey: `refund-webhook:${order._id}:${eventName}:${recipientId}`,
    });
  }
}


// PROCESS PAYSTACK REFUND EVENTS
async function processPaystackRefundWebhook(event) {
  const eventStatuses = {
    "refund.pending": "pending",
    "refund.processing": "processing",
    "refund.needs-attention": "needs_attention",
    "refund.failed": "failed",
    "refund.processed": "processed",
  };

  const nextStatus = eventStatuses[event?.event];

  if (!nextStatus) return;

  const data = event.data || {};

  const refundReference =
    typeof data.refund_reference === "string"
      ? data.refund_reference.trim()
      : "";

  const transactionReference =
    typeof data.transaction_reference === "string"
      ? data.transaction_reference.trim()
      : "";

  const amountKobo = Number(data.amount);
  const currency = data.currency;

  if (
    !Number.isSafeInteger(amountKobo) ||
    amountKobo <= 0 ||
    currency !== "NGN" ||
    (!refundReference && !transactionReference)
  ) {
    console.warn("Paystack refund webhook has invalid details.");
    return;
  }

  let checkout = null;

  if (transactionReference) {
    checkout = await Checkout.findOne({
      reference: transactionReference,
    })
      .select("_id reference currency")
      .lean();

    if (!checkout) {
      console.warn(
        "Refund webhook transaction was not found:",
        transactionReference
      );
      return;
    }
  }

  // Prefer the unique refund reference supplied by Paystack.
  let order = refundReference
    ? await Order.findOne({ refundReference })
    : null;

  // Some Paystack webhook examples have a null refund_reference.
  // Fall back only when exactly one order matches the transaction
  // and amount. Never guess when multiple seller orders match.
  if (!order && !refundReference && checkout) {
    const candidates = await Order.find({
      checkout: checkout._id,
      paymentStatus: "refund_pending",
      refundAmountKobo: amountKobo,
      refundStatus: {
        $in: [
          "initiating",
          "pending",
          "processing",
          "needs_attention",
        ],
      },
    }).limit(2);

    if (candidates.length !== 1) {
      console.warn(
        "Refund webhook could not be matched uniquely:",
        transactionReference,
        amountKobo
      );
      return;
    }

    order = candidates[0];
  }

  if (!order) {
    console.warn("No order found for Paystack refund webhook.");
    return;
  }

  if (
    order.refundAmountKobo !== amountKobo ||
    order.currency !== currency
  ) {
    console.warn(
      "Paystack refund amount or currency did not match order:",
      order.orderNumber
    );
    return;
  }

  if (
    checkout &&
    order.checkout.toString() !== checkout._id.toString()
  ) {
    console.warn(
      "Paystack refund transaction did not match order:",
      order.orderNumber
    );
    return;
  }

  const paystackRefundId =
    data.id !== undefined && data.id !== null
      ? Number(data.id)
      : null;

  // A processed refund is final. Ignore older events arriving late.
  if (order.refundStatus === "processed") return;

  // A failed refund can only move forward if Paystack later confirms
  // that it was actually processed.
  if (
    order.refundStatus === "failed" &&
    nextStatus !== "processed" &&
    nextStatus !== "failed"
  ) {
    return;
  }

  // FINAL SUCCESS: restore this order's product inventory exactly once.
  if (nextStatus === "processed") {
    const session = await mongoose.startSession();
    let processedOrder = null;

    try {
      await session.withTransaction(async () => {
        const currentOrder = await Order.findById(order._id)
          .session(session);

        if (!currentOrder) {
          throw new Error("Order disappeared during refund processing.");
        }

        // Already restored by an earlier successful webhook.
        if (currentOrder.inventoryRestoredAt) {
          processedOrder = await Order.findOneAndUpdate(
            {
              _id: currentOrder._id,
              inventoryRestoredAt: { $ne: null },
            },
            {
              $set: {
                refundStatus: "processed",
                paymentStatus: "refunded",
                status: "cancelled",
                cancellationStatus: "cancelled",
                refundedAt:
                  currentOrder.refundedAt || new Date(),
                refundFailureReason: "",
                ...(paystackRefundId !== null
                  ? { paystackRefundId }
                  : {}),
              },
            },
            { new: true, session }
          );

          return;
        }

        const restoredAt = new Date();

        // Claim the one-time inventory restoration inside the same
        // transaction as the product stock updates.
        const claimedOrder = await Order.findOneAndUpdate(
          {
            _id: currentOrder._id,
            refundReference: currentOrder.refundReference,
            inventoryRestoredAt: null,
          },
          {
            $set: {
              refundStatus: "processed",
              paymentStatus: "refunded",
              status: "cancelled",
              cancellationStatus: "cancelled",
              refundedAt: restoredAt,
              inventoryRestoredAt: restoredAt,
              refundFailureReason: "",
              ...(paystackRefundId !== null
                ? { paystackRefundId }
                : {}),
            },
          },
          { new: true, session }
        );

        if (!claimedOrder) {
          const latestOrder = await Order.findById(order._id)
            .session(session);

          if (latestOrder?.inventoryRestoredAt) {
            processedOrder = latestOrder;
            return;
          }

          throw new Error(
            "Could not safely claim inventory restoration."
          );
        }

        // Services do not have stock to restore.
        for (const item of claimedOrder.items) {
          if (item.productType !== "product") continue;

          await restoreInventoryItem(
            {
              product: item.product,
              variantId: item.variantId,
              quantity: item.quantity,
            },
            session
          );
        }

        processedOrder = claimedOrder;
      });

      if (!processedOrder) {
        throw new Error(
          "Refund transaction completed without an updated order."
        );
      }
    } finally {
      await session.endSession();
    }

    await notifyRefundOrderParties(
      processedOrder,
      "refund.processed"
    );

    return;
  }

  // PENDING, PROCESSING, NEEDS ATTENTION, OR FAILED
  const update = {
    refundStatus: nextStatus,
  };

  if (paystackRefundId !== null) {
    update.paystackRefundId = paystackRefundId;
  }

  if (nextStatus === "failed") {
    update.paymentStatus = "paid";
    update.status =
      order.statusBeforeCancellation ||
      "awaiting_seller_confirmation";
    update.cancellationStatus = "requested";
    update.refundFailureReason = cleanText(
      data.reason || data.message ||
        "Paystack could not process the refund.",
      300
    );
  } else {
    update.paymentStatus = "refund_pending";
  }

  const updatedOrder = await Order.findOneAndUpdate(
    {
      _id: order._id,
      refundReference: order.refundReference,
      refundStatus: { $nin: ["processed", "failed"] },
    },
    { $set: update },
    { new: true }
  );

  if (
    updatedOrder &&
    [
      "refund.needs-attention",
      "refund.failed",
    ].includes(event.event)
  ) {
    await notifyRefundOrderParties(
      updatedOrder,
      event.event
    );
  }
}



export const handlePaystackWebhook = async (req, res) => {
  try {
    if (!verifyWebhookSignature(req)) {
      return res.sendStatus(401);
    }

    const event = req.body;

    const refundEvents = new Set([
      "refund.pending",
      "refund.processing",
      "refund.needs-attention",
      "refund.failed",
      "refund.processed",
    ]);

    if (refundEvents.has(event?.event)) {
      await processPaystackRefundWebhook(event);
      return res.sendStatus(200);
    }

    // Keep the existing successful-payment webhook working.
    if (event?.event !== "charge.success") {
      return res.sendStatus(200);
    }

    const paymentData = event.data;

    const checkout = await Checkout.findOne({
      reference: paymentData?.reference,
    });

    if (!checkout) {
      return res.sendStatus(200);
    }

    const markedPaid = await markCheckoutPaid(
      checkout,
      paymentData
    );

    if (!markedPaid) {
      console.warn(
        "Paystack webhook did not match checkout:",
        checkout.reference
      );

      return res.sendStatus(200);
    }

    return res.sendStatus(200);
  } catch (error) {
    console.error("Paystack webhook error:", error.message);

    // Paystack can retry when the server returns an error.
    return res.sendStatus(500);
  }
};


// RECONCILE CHECKOUTS WITH UNRESOLVED PAYMENTS
export const reconcilePendingCheckouts = async () => {
  const now = new Date();

  const pendingCheckouts = await Checkout.find({
    status: "pending",
    inventoryState: "reserved",
    reconcileAfter: { $lte: now },
  })
    .sort({ reconcileAfter: 1 })
    .limit(10);

  for (const checkout of pendingCheckouts) {
    try {
      const result = await paystackRequest(
        `/transaction/verify/${encodeURIComponent(
          checkout.reference
        )}`
      );

      const paymentData = result.data;

      // Never release stock based on mismatched payment details.
      if (
        paymentData?.reference !== checkout.reference ||
        Number(paymentData.amount) !== checkout.amountKobo ||
        paymentData.currency !== checkout.currency
      ) {
        throw new Error(
          "Paystack verification did not match the checkout."
        );
      }

      if (paymentData.status === "success") {
        const markedPaid = await markCheckoutPaid(
          checkout,
          paymentData
        );

        if (!markedPaid) {
          console.error(
            "Payment succeeded but inventory was already released:",
            checkout.reference
          );
        }

        continue;
      }

      if (
  ["failed", "abandoned", "reversed"].includes(paymentData.status)
) {
        await markCheckoutFailed(
          checkout,
          `Paystack confirmed payment status: ${paymentData.status}.`
        );

        continue;
      }

      // The payment is still pending or processing.
      await Checkout.updateOne(
        {
          _id: checkout._id,
          status: "pending",
          inventoryState: "reserved",
        },
        {
          $set: {
            lastReconciledAt: new Date(),
            reconcileAfter: new Date(
              Date.now() + 10 * 60 * 1000
            ),
          },
        }
      );
    } catch (error) {
      console.error(
        `Checkout reconciliation failed (${checkout.reference}):`,
        error.message
      );

      if (error.paystackHttpStatus === 404) {
  await markCheckoutFailed(
    checkout,
    "Paystack could not find this transaction reference."
  );

  continue;
}

      // Keep the inventory reserved and retry later.
      await Checkout.updateOne(
        {
          _id: checkout._id,
          status: "pending",
          inventoryState: "reserved",
        },
        {
          $set: {
            lastReconciledAt: new Date(),
            reconcileAfter: new Date(
              Date.now() + 5 * 60 * 1000
            ),
          },
        }
      );
    }
  }
};


// BUYER ORDER HISTORY
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      buyer: req.user._id,
      paymentStatus: {
        $in: ["paid", "refund_pending", "refunded"],
      },
    })
      .populate("sellerWorkspace", "phone businessProfile")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      orders: orders.map(serializeOrder),
    });
  } catch (error) {
    console.error("Get buyer orders error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load your orders.",
    });
  }
};


// BUSINESS ORDER MANAGEMENT
export const getBusinessOrders = async (req, res) => {
  try {
    const userId = req.user._id.toString();

    const isManager =
      req.workspace.owner.toString() === userId ||
      req.workspace.members?.some(
        (member) =>
          member.user.toString() === userId &&
          ["owner", "admin"].includes(member.role)
      );

    if (!isManager) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to manage orders.",
      });
    }

    const orders = await Order.find({
      sellerWorkspace: req.workspace._id,
      paymentStatus: {
        $in: ["paid", "refund_pending", "refunded"],
      },
    })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      orders: orders.map(serializeOrder),
    });
  } catch (error) {
    console.error("Get business orders error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load business orders.",
    });
  }
};

// UPDATE BUSINESS ORDER STATUS
export const updateBusinessOrderStatus = async (req, res) => {
  try {
    const userId = req.user._id.toString();

    // Only business owners and admins can update orders.
    const isManager =
      req.workspace.owner.toString() === userId ||
      req.workspace.members?.some(
        (member) =>
          member.user.toString() === userId &&
          ["owner", "admin"].includes(member.role)
      );

    if (!isManager) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to update orders.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const transitions = {
      awaiting_seller_confirmation: ["confirmed"],
      confirmed: ["processing"],
      processing: ["shipped"],
      shipped: ["delivered"],
    };

    const nextStatus = cleanText(req.body?.status, 40);

    // Find an order belonging to this seller workspace.
    let order = await Order.findOne({
      _id: req.params.orderId,
      sellerWorkspace: req.workspace._id,
      paymentStatus: "paid",
      cancellationStatus: {
        $nin: ["requested", "approved", "cancelled"],
      },
    });

    if (!order) {
      return res.status(409).json({
        success: false,
        message:
          "This order is unavailable for status updates. Check its cancellation status.",
      });
    }

    // Validate the requested transition.
    const allowed = transitions[order.status] || [];

    if (!allowed.includes(nextStatus)) {
      return res.status(409).json({
        success: false,
        message: "This order status change is not allowed.",
      });
    }

    // Atomic update prevents shipping if cancellation was
    // requested while this operation was being processed.
    order = await Order.findOneAndUpdate(
      {
        _id: order._id,
        sellerWorkspace: req.workspace._id,
        paymentStatus: "paid",
        status: order.status,
        cancellationStatus: {
          $nin: ["requested", "approved", "cancelled"],
        },
      },
      {
        $set: {
          status: nextStatus,
        },
      },
      {
        new: true,
      }
    );

    if (!order) {
      return res.status(409).json({
        success: false,
        message:
          "The order changed while you were updating it. Refresh and try again.",
      });
    }

    // Notify the buyer about the status change.
    const buyerMessages = {
      confirmed: {
        title: "Order confirmed",
        message: `The seller has confirmed order ${order.orderNumber}.`,
      },

      processing: {
        title: "Order being prepared",
        message: `Order ${order.orderNumber} is now being processed.`,
      },

      shipped: {
        title: "Order shipped",
        message: `Order ${order.orderNumber} has been marked as shipped.`,
      },

      delivered: {
        title: "Order delivered",
        message: `Order ${order.orderNumber} has been marked as delivered.`,
      },
    };

    const notification = buyerMessages[nextStatus];

    if (notification) {
      await createNotificationOnce({
        recipient: order.buyer,
        workspace: null,
        order: order._id,
        type: "order_status",
        title: notification.title,
        message: notification.message,
        href: "/dashboard/individual/orders",
        dedupeKey: `order-status:${order._id}:${nextStatus}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated.",
      order: serializeOrder(order),
    });
  } catch (error) {
    console.error(
      "Update business order error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Unable to update this order.",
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

    const requestedAt = new Date();

    // Allow a fresh request when the seller rejected
    // the previous request.
    const order = await Order.findOneAndUpdate(
      {
        _id: orderId,
        buyer: req.user._id,
        paymentStatus: "paid",

        cancellationStatus: {
          $in: ["none", "rejected"],
        },

        // Never allow a new request while a refund
        // is already being processed or completed.
        refundStatus: {
          $nin: [
            "initiating",
            "pending",
            "processing",
            "needs_attention",
            "processed",
          ],
        },

        status: {
          $nin: [
            "shipped",
            "delivered",
            "cancelled",
            "cancellation_pending_refund",
          ],
        },
      },
      {
        $set: {
          cancellationStatus: "requested",
          cancellationReason: reason,
          cancellationRequestedAt: requestedAt,

          cancellationReviewedAt: null,
          cancellationReviewedBy: null,
          cancellationReviewNote: "",
        },
      },
      { new: true }
    );

    if (!order) {
      return res.status(409).json({
        success: false,
        message:
          "This order cannot be cancelled, or it already has an active cancellation or refund request.",
      });
    }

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

    const requestVersion =
      order.cancellationRequestedAt?.getTime() ||
      requestedAt.getTime();

    for (const recipientId of recipients) {
      await createNotificationOnce({
        recipient: recipientId,
        workspace: order.sellerWorkspace,
        order: order._id,
        type: "order_cancel_request",
        title: "Cancellation requested",
        message:
          `The buyer requested cancellation of order ${order.orderNumber}. Reason: ${reason}`,
        href: "/dashboard/business/orders",

        // Each new request gets its own notification.
        dedupeKey:
          `cancel-request:${order._id}:${recipientId}:${requestVersion}`,
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "Your cancellation request has been sent to the seller.",
    });
  } catch (error) {
    console.error(
      "Order cancellation request error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Unable to submit your cancellation request.",
    });
  }
};


// SELLER REVIEWS A CANCELLATION REQUEST
export const reviewOrderCancellation = async (req, res) => {
  try {
    const { orderId } = req.params;
    const decision = cleanText(req.body?.decision, 20).toLowerCase();
    const reviewNote = cleanText(req.body?.note, 300);

    if (!mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    if (!["approve", "reject"].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: "Decision must be approve or reject.",
      });
    }

    // Only business owners and admins can review cancellations.
    const userId = req.user._id.toString();

    const isManager =
      req.workspace.owner.toString() === userId ||
      req.workspace.members?.some(
        (member) =>
          member.user?.toString() === userId &&
          ["owner", "admin"].includes(member.role)
      );

    if (!isManager) {
      return res.status(403).json({
        success: false,
        message:
          "Only business owners and admins can review cancellations.",
      });
    }

    // Orders that have shipped, been delivered, or already
    // been cancelled cannot enter this refund workflow.
    const eligibleOrderFilter = {
      _id: orderId,
      sellerWorkspace: req.workspace._id,
      paymentStatus: "paid",
      cancellationStatus: "requested",
      status: {
        $nin: [
          "shipped",
          "delivered",
          "cancelled",
          "cancellation_pending_refund",
        ],
      },
    };

    const existingOrder = await Order.findOne(
      eligibleOrderFilter
    );

    if (!existingOrder) {
      return res.status(409).json({
        success: false,
        message:
          "This cancellation request is unavailable or the order can no longer be cancelled.",
      });
    }

    const requestVersion =
      existingOrder.cancellationRequestedAt?.getTime() ||
      Date.now();

    // REJECT CANCELLATION
    if (decision === "reject") {
      const rejectedOrder = await Order.findOneAndUpdate(
        eligibleOrderFilter,
        {
          $set: {
            cancellationStatus: "rejected",
            cancellationReviewedAt: new Date(),
            cancellationReviewedBy: req.user._id,
            cancellationReviewNote: reviewNote,
          },
        },
        { new: true }
      );

      if (!rejectedOrder) {
        return res.status(409).json({
          success: false,
          message:
            "This cancellation request has already been reviewed.",
        });
      }

      await createNotificationOnce({
        recipient: rejectedOrder.buyer,
        workspace: null,
        order: rejectedOrder._id,
        type: "order_cancel_update",
        title: "Cancellation request rejected",
        message: reviewNote
          ? `Your cancellation request for order ${rejectedOrder.orderNumber} was rejected: ${reviewNote}`
          : `Your cancellation request for order ${rejectedOrder.orderNumber} was rejected.`,
        href: "/dashboard/individual/orders",
        dedupeKey:
          `cancel-rejected:${rejectedOrder._id}:${requestVersion}`,
      });

      return res.status(200).json({
        success: true,
        message: "Cancellation request rejected.",
      });
    }

    // APPROVAL: CHECK THE ORIGINAL CHECKOUT PAYMENT.
    const checkout = await Checkout.findById(
      existingOrder.checkout
    );

    if (
      !checkout ||
      checkout.status !== "paid" ||
      (!checkout.paystackTransactionId && !checkout.reference)
    ) {
      return res.status(409).json({
        success: false,
        message:
          "The original payment record is unavailable. Contact support.",
      });
    }

    const refundReference = `uplinka-${randomUUID()}`;

    // Atomically claim this cancellation request.
    // This prevents two managers from starting two refunds.
    const order = await Order.findOneAndUpdate(
      eligibleOrderFilter,
      {
        $set: {
          cancellationStatus: "approved",
          cancellationReviewedAt: new Date(),
          cancellationReviewedBy: req.user._id,
          cancellationReviewNote: reviewNote,

          refundStatus: "initiating",
          refundReference,
          refundAmountKobo: existingOrder.totalKobo,
          refundFailureReason: "",

          statusBeforeCancellation: existingOrder.status,
          paymentStatus: "refund_pending",
          status: "cancellation_pending_refund",
        },
      },
      { new: true }
    );

    if (!order) {
      return res.status(409).json({
        success: false,
        message:
          "This cancellation request has already been reviewed.",
      });
    }

    // START THE REFUND WITH PAYSTACK.
    let refundResult;

    try {
      refundResult = await paystackRequest("/refund", {
        method: "POST",
        body: {
          transaction:
            checkout.paystackTransactionId || checkout.reference,
          amount: order.totalKobo,
          currency: order.currency,
          reference: refundReference,
          customer_note: "Refund for cancelled Uplinka order.",
          merchant_note: `Refund for order ${order.orderNumber}.`,
        },
      });
    } catch (error) {
      // A duplicate reference may mean Paystack already received
      // the original request. Check before treating it as a failure.
      if (error.paystackHttpStatus === 409) {
        try {
          refundResult = await paystackRequest(
            `/refund?reference=${encodeURIComponent(refundReference)}`
          );
        } catch (lookupError) {
          console.error(
            "Refund lookup after duplicate response failed:",
            lookupError.message
          );

          // Do not start another refund while the result is uncertain.
          return res.status(202).json({
            success: true,
            message:
              "Refund status is being reconciled. Do not submit another refund request.",
          });
        }
      } else if (error.paystackApiRejected) {
        // Paystack definitively rejected the request.
        // Restore the order state so the seller can retry.
        await Order.updateOne(
          {
            _id: order._id,
            refundReference,
            refundStatus: "initiating",
          },
          {
            $set: {
              cancellationStatus: "requested",
              refundStatus: "failed",
              paymentStatus: "paid",
              status: existingOrder.status,
              refundFailureReason: cleanText(
                error.message,
                300
              ),
            },
          }
        );

        await createNotificationOnce({
          recipient: order.buyer,
          workspace: null,
          order: order._id,
          type: "order_refund",
          title: "Refund could not be started",
          message:
            `The refund for order ${order.orderNumber} could not be started. The seller can review the request again.`,
          href: "/dashboard/individual/orders",
          dedupeKey:
            `refund-start-failed:${order._id}:${refundReference}`,
        });

        return res.status(502).json({
          success: false,
          message:
            "Paystack rejected the refund request. The cancellation request is available for another review.",
        });
      } else {
        // A timeout or network error does not prove that Paystack
        // rejected the request. Keep it in initiating state.
        console.error(
          "Refund initiation result is uncertain:",
          error.message
        );

        return res.status(202).json({
          success: true,
          message:
            "Refund initiation is awaiting confirmation. Do not submit another refund request.",
        });
      }
    }

    if (!refundResult?.data) {
      return res.status(202).json({
        success: true,
        message:
          "Paystack received the request, but confirmation is still pending. Do not submit another refund request.",
      });
    }

    const statusMap = {
      pending: "pending",
      processing: "processing",
      "needs-attention": "needs_attention",
    };

    const returnedStatus = cleanText(
      refundResult.data.status,
      40
    ).toLowerCase();

    const refundStatus =
      statusMap[returnedStatus] || "pending";

    // Do not mark an order as refunded here.
    // The refund.processed webhook handles final confirmation
    // and one-time inventory restoration.
    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        refundReference,
        refundStatus: "initiating",
      },
      {
        $set: {
          refundStatus,
          paystackRefundId:
            refundResult.data.id || null,
        },
      },
      { new: true }
    );

    const latestOrder =
      updatedOrder || await Order.findById(order._id);

    if (latestOrder?.refundStatus !== "processed") {
      await createNotificationOnce({
        recipient: order.buyer,
        workspace: null,
        order: order._id,
        type: "order_refund",
        title: "Refund initiated",
        message:
          `The seller approved cancellation of order ${order.orderNumber}. Your refund is being processed.`,
        href: "/dashboard/individual/orders",
        dedupeKey:
          `refund-initiated:${order._id}:${refundReference}`,
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "Cancellation approved and refund initiated.",
    });
  } catch (error) {
    console.error(
      "Cancellation review error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to review this cancellation request.",
    });
  }
};