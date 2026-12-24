import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    variantId: {
      type: String,
      default: "",
    },

    productName: {
      type: String,
      required: true,
      trim: true,
    },

    productType: {
      type: String,
      enum: ["product", "service"],
      required: true,
    },

    imageUrl: {
      type: String,
      default: "",
    },

    variantLabel: {
      type: String,
      default: "",
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    unitPriceKobo: {
      type: Number,
      required: true,
      min: 1,
    },

    lineTotalKobo: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { _id: false }
);

const deliverySchema = new mongoose.Schema(
  {
    recipientName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },

    contactPhone: {
  type: String,
  trim: true,
  maxlength: 30,
  default: "",
},

    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },

    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    checkout: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Checkout",
      required: true,
    },

    orderNumber: {
      type: String,
      required: true,
      unique: true,
    },

    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    buyerWorkspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },

    sellerWorkspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },

    sellerName: {
      type: String,
      required: true,
      trim: true,
    },

    sellerContactPhone: {
  type: String,
  trim: true,
  maxlength: 30,
  default: "",
},

    buyerName: {
      type: String,
      required: true,
      trim: true,
    },

    buyerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "An order must contain at least one item.",
      },
    },

    delivery: {
      type: deliverySchema,
      required: true,
    },

    subtotalKobo: {
      type: Number,
      required: true,
      min: 1,
    },

    deliveryFeeKobo: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalKobo: {
      type: Number,
      required: true,
      min: 1,
    },

    currency: {
      type: String,
      enum: ["NGN"],
      default: "NGN",
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },

    status: {
      type: String,
      enum: [
        "awaiting_payment",
        "awaiting_seller_confirmation",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
      ],
      default: "awaiting_payment",
    },
  },
  { timestamps: true }
);

orderSchema.index({ buyer: 1, createdAt: -1 });
orderSchema.index({ sellerWorkspace: 1, createdAt: -1 });
orderSchema.index({ checkout: 1 });

export default mongoose.model("Order", orderSchema);
