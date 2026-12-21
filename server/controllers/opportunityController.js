
import Campaign from "../models/Campaign.js";

// Return only approved, active campaigns to individual accounts.
export const getActiveOpportunities = async (req, res) => {
  try {
    const campaigns = await Campaign.find({
      status: "active",
    })
      .populate("owner", "name accountType isActive")
      .populate("workspace", "name type isActive")
      .populate(
        "product",
        "category imageUrl hasVariants variants"
      )
      .sort({ reviewedAt: -1, createdAt: -1 })
      .lean();

    const opportunities = campaigns
      .filter(
  (campaign) =>
    campaign.owner &&
    campaign.owner.isActive &&
    campaign.workspace &&
    campaign.workspace.type === "business" &&
    campaign.workspace.isActive
)
      .map((campaign) => {
        const product = campaign.product || {};
        const variants = Array.isArray(product.variants)
          ? product.variants
          : [];

        const hasStockTracking = Boolean(product.hasVariants);

        const totalStock = hasStockTracking
          ? variants.reduce(
              (total, variant) =>
                total + (Number(variant.quantity) || 0),
              0
            )
          : null;

        return {
          id: campaign._id.toString(),

          businessName: campaign.workspace.name,

          title: campaign.title,
          description: campaign.description,
          requirements: campaign.requirements,

          category:
            campaign.productType === "product"
              ? "products"
              : "services",

          type:
            campaign.productType === "product"
              ? "Product promotion"
              : "Service promotion",

          productName: campaign.productName,
          productCategory: product.category || "",
          productImageUrl: product.imageUrl || "",

          productPrice: campaign.productPrice,
          productPriceMode: campaign.productPriceMode,

          rewardType: campaign.rewardType,
          rewardValue: campaign.rewardValue,

          hasStockTracking,
          stockEntryCount: hasStockTracking
            ? variants.length
            : 0,
          totalStock,

          createdAt: campaign.createdAt,
          reviewedAt: campaign.reviewedAt || null,
        };
      });

    return res.status(200).json({
      success: true,
      opportunities,
    });
  } catch (error) {
    console.error("Active opportunities error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve active opportunities.",
    });
  }
};
