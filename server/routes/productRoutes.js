import express from "express";

import authenticate from "../middleware/authenticate.js";
import requireTrustedOrigin from "../middleware/requireTrustedOrigin.js";
import handleProductImageUpload from "../middleware/uploadProductImage.js";
import requireBusinessWorkspace from "../middleware/requireBusinessWorkspace.js";

import {
  getMyProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
    publishProduct,
  unpublishProduct,
} from "../controllers/productController.js";

const router = express.Router();


router.use(requireTrustedOrigin);
router.use(authenticate);
router.use(requireBusinessWorkspace);

// Upload product image
router.post(
  "/upload-image",
  handleProductImageUpload,
  uploadProductImage
);

// Product routes
router.get("/", getMyProducts);

router.post("/", createProduct);
router.post("/:productId/publish", publishProduct);

router.post("/:productId/unpublish", unpublishProduct);

router.patch("/:productId", updateProduct);

router.delete("/:productId", deleteProduct);

export default router;
