import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    type: {
      type: String,
      enum: ["product", "service"],
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 90,
    },

    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    priceMode: {
      type: String,
      enum: ["fixed", "quote"],
      default: "fixed",
    },

    price: {
      type: Number,
      min: 0.01,
      default: null,
    },

    imageUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    status: {
      type: String,
      enum: ["draft", "pending", "approved", "rejected", "archived"],
      default: "draft",
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ owner: 1, updatedAt: -1 });

const Product = mongoose.model("Product", productSchema);

export default Product;
