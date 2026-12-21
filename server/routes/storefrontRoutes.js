import express from "express";

import {
  getPublicStorefront,
} from "../controllers/storefrontController.js";

const router = express.Router();

router.get("/:storeSlug", getPublicStorefront);

export default router;