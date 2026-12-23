import Product from "../models/Product.js";
import SellerApplication from "../models/SellerApplication.js";
import Workspace from "../models/Workspace.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getNumber(value, fallback, min, max) {
  const number = Number(value);

  if (!Number.isInteger(number)) return fallback;

  return Math.min(max, Math.max(min, number));
}

export const getMarketplaceListings = async (req, res) => {
  try {
    const page = getNumber(req.query.page, 1, 1, 100000);
    const limit = getNumber(req.query.limit, 16, 1, 48);

    const search = String(req.query.search || "")
      .trim()
      .slice(0, 100);

    const category = String(req.query.category || "")
      .trim()
      .slice(0, 60);

    const type = ["product", "service"].includes(req.query.type)
      ? req.query.type
      : "all";

    const sort = ["newest", "price-low", "price-high"].includes(
      req.query.sort
    )
      ? req.query.sort
      : "newest";

    // Only approved sellers can appear in the public marketplace.
    const approvedWorkspaceIds = await SellerApplication.distinct(
      "workspace",
      { status: "approved" }
    );

    if (approvedWorkspaceIds.length === 0) {
      return res.status(200).json({
        success: true,
        listings: [],
        categories: [],
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0,
        },
      });
    }

    // Exclude inactive or non-business workspaces.
    const workspaces = await Workspace.find({
      _id: { $in: approvedWorkspaceIds },
      type: "business",
      isActive: true,
    })
      .select("name storeSlug businessProfile")
      .lean();

    if (workspaces.length === 0) {
      return res.status(200).json({
        success: true,
        listings: [],
        categories: [],
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0,
        },
      });
    }

    const workspaceIds = workspaces.map((workspace) => workspace._id);

    const workspaceMap = new Map(
      workspaces.map((workspace) => [
        workspace._id.toString(),
        workspace,
      ])
    );

    const productFilter = {
      status: "published",
      workspace: { $in: workspaceIds },
    };

    if (type !== "all") {
      productFilter.type = type;
    }

    if (category) {
      productFilter.category = new RegExp(
        `^${escapeRegex(category)}$`,
        "i"
      );
    }

    if (search) {
      const searchRegex = new RegExp(escapeRegex(search), "i");

      const matchingWorkspaceIds = workspaces
        .filter((workspace) => {
          const profile = workspace.businessProfile || {};

          const searchableBusinessValues = [
            workspace.name,
            profile.businessName,
            profile.industry,
            profile.city,
            profile.state,
          ];

          return searchableBusinessValues.some((value) =>
            searchRegex.test(String(value || ""))
          );
        })
        .map((workspace) => workspace._id);

      productFilter.$or = [
        { name: searchRegex },
        { description: searchRegex },
        { category: searchRegex },
      ];

      if (matchingWorkspaceIds.length > 0) {
        productFilter.$or.push({
          workspace: { $in: matchingWorkspaceIds },
        });
      }
    }

    let sortOptions = { createdAt: -1, _id: -1 };

    if (sort === "price-low") {
      sortOptions = { priceMode: 1, price: 1, createdAt: -1 };
    }

    if (sort === "price-high") {
      sortOptions = { priceMode: 1, price: -1, createdAt: -1 };
    }

    const skip = (page - 1) * limit;

    const [products, total, categoryValues] = await Promise.all([
      Product.find(productFilter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean(),

      Product.countDocuments(productFilter),

      Product.distinct("category", {
        status: "published",
        workspace: { $in: workspaceIds },
      }),
    ]);

    const listings = products
      .map((product) => {
        const workspace = workspaceMap.get(
          product.workspace?.toString()
        );

        if (!workspace) return null;

        const profile = workspace.businessProfile || {};

        return {
          id: product._id.toString(),
          type: product.type,
          name: product.name,
          category: product.category,
          description: product.description,
          priceMode: product.priceMode,
          price: product.price,
          imageUrl: product.imageUrl || "",
          hasVariants: Boolean(product.hasVariants),
          stockQuantity: product.stockQuantity ?? 0,

        variants: (product.variants || []).map((variant) => ({
  id: variant._id?.toString(),
  attributes: variant.attributes || [],
  quantity: variant.quantity,
  imageUrl: variant.imageUrl || "",
})),

          seller: {
            name: profile.businessName || workspace.name,
            storeSlug: workspace.storeSlug || "",
            logoUrl: profile.logoUrl || "",
            city: profile.city || "",
            state: profile.state || "",
            whatsappNumber: profile.whatsappNumber || "",
            phone: profile.phone || "",
            verified: true,
          },
        };
      })
      .filter(Boolean);

    const categories = categoryValues
      .filter((value) => typeof value === "string" && value.trim())
      .sort((a, b) => a.localeCompare(b));

    return res.status(200).json({
      success: true,
      listings,
      categories,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Marketplace error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load marketplace listings.",
    });
  }
};
