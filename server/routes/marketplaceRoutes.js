import express from "express";
import { getMarketplaceListings } from "../controllers/marketplaceController.js";

const router = express.Router();

router.get("/", getMarketplaceListings);

export default router;
