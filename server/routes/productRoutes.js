import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";
import handleProductImageUpload from "../middleware/uploadProductImage.js";

import {
  getMyProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
} from "../controllers/productController.js";

import {
  getMyProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";

const router = express.Router();

const requireBusinessAccount = (req, res, next) => {
  if (req.user?.accountType !== "business") {
    return res.status(403).json({
      success: false,
      message: "Only business accounts can manage listings.",
    });
  }

  next();
};

router.use(requireTrustedOrigin);
router.use(authenticate);
router.use(requireBusinessAccount);
router.post(
  "/upload-image",
  handleProductImageUpload,
  uploadProductImage
);

router.get("/", getMyProducts);

router.post("/", createProduct);

router.patch("/:productId", updateProduct);

router.delete("/:productId", deleteProduct);

export default router;
