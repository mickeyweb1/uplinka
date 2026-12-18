import mongoose from "mongoose";
import Product from "../models/Product.js";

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
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
});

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

  return {
    data: {
      type,
      name,
      category,
      description,
      priceMode,
      price,
      imageUrl,
    },
  };
};

// GET ALL LISTINGS BELONGING TO THE LOGGED-IN BUSINESS
export const getMyProducts = async (req, res) => {
  try {
    const products = await Product.find({
      owner: req.user._id,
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
      status: "draft",
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Draft listing not found.",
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

    const product = await Product.findOneAndDelete({
      _id: req.params.productId,
      owner: req.user._id,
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
