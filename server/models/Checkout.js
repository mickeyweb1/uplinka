import mongoose from "mongoose";

const inventoryReservationSchema = new mongoose.Schema(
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

    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Reserved quantity must be a whole number.",
      },
    },
  },
  { _id: false }
);

const checkoutSchema = new mongoose.Schema(
  {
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

    orders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
      },
    ],

    reference: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    amountKobo: {
      type: Number,
      required: true,
      min: 1,
    },

    currency: {
      type: String,
      enum: ["NGN"],
      default: "NGN",
    },

    status: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },

    // Tracks the inventory reservation lifecycle.
    inventoryState: {
      type: String,
      enum: ["none", "reserved", "committed", "released"],
      default: "none",
    },

    // Products and quantities held for this checkout.
    inventoryReservations: {
      type: [inventoryReservationSchema],
      default: [],
    },

    // Time when unresolved payments should be checked again.
    // This is NOT an automatic stock-release deadline.
    reconcileAfter: {
      type: Date,
      default: null,
    },

    lastReconciledAt: {
      type: Date,
      default: null,
    },

    releasedAt: {
      type: Date,
      default: null,
    },

    releaseReason: {
      type: String,
      default: "",
      maxlength: 200,
    },

    authorizationUrl: {
      type: String,
      default: "",
    },

    accessCode: {
      type: String,
      default: "",
    },

    paystackTransactionId: {
      type: Number,
      default: null,
    },

    paidAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

checkoutSchema.index({ buyer: 1, createdAt: -1 });

checkoutSchema.index({
  status: 1,
  inventoryState: 1,
  reconcileAfter: 1,
});

export default mongoose.model("Checkout", checkoutSchema);