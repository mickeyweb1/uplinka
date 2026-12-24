
import mongoose from "mongoose";

const variantSchema = new mongoose.Schema(
  {
    attributes: {
      type: [
        {
          name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 40,
          },
          value: {
            type: String,
            required: true,
            trim: true,
            maxlength: 60,
          },
          _id: false,
        },
      ],
      default: [],
    },

    quantity: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be a whole number.",
      },
    },

    imageUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
  },
  { timestamps: false }
);

const productSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    workspace: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Workspace",
  default: null,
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

    hasVariants: {
      type: Boolean,
      default: false,
    },
    stockQuantity: {
  type: Number,
  min: 0,
  default: 0,
  validate: {
    validator: Number.isInteger,
    message: "Stock quantity must be a whole number.",
  },
},

    variants: {
      type: [variantSchema],
      default: [],
    },

    status: {
  type: String,
  enum: [
    "draft",
    "pending",
    "approved",
    "rejected",
    "published",
    "archived",
  ],
  default: "draft",
},
  },
  {
    timestamps: true,
  }
);

productSchema.index({ owner: 1, updatedAt: -1 });
productSchema.index({
  workspace: 1,
  status: 1,
  updatedAt: -1,
});

const Product = mongoose.model("Product", productSchema);

export default Product;
