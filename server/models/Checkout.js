import mongoose from "mongoose";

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

export default mongoose.model("Checkout", checkoutSchema);
