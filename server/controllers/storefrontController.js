import Workspace from "../models/Workspace.js";
import Product from "../models/Product.js";
import SellerApplication from "../models/SellerApplication.js";


export const getPublicStorefront = async (req, res) => {
  try {
    const storeSlug = String(req.params.storeSlug || "")
      .trim()
      .toLowerCase();

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(storeSlug)) {
      return res.status(404).json({
        success: false,
        message: "Storefront not found.",
      });
    }

    const workspace = await Workspace.findOne({
      storeSlug,
      type: "business",
      isActive: true,
    })
      .select("name storeSlug businessProfile")
      .lean();

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "This storefront does not exist.",
      });
    }

    // Only verified businesses have public storefronts.
    const application = await SellerApplication.findOne({
      workspace: workspace._id,
      status: "approved",
    })
      .select("_id")
      .lean();

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "This storefront is not available.",
      });
    }

    // Only published products are visible.
    const products = await Product.find({
      workspace: workspace._id,
      status: "published",
    })
      .sort({ updatedAt: -1 })
      .lean();

    const profile = workspace.businessProfile || {};

    const publicStore = {
      name: profile.businessName || workspace.name,
      slug: workspace.storeSlug,
      tagline: profile.tagline || "",
      industry: profile.industry || "",
      description: profile.description || "",
      phone: profile.phone || "",
      whatsappNumber: profile.whatsappNumber || "",
      contactEmail: profile.contactEmail || "",
      state: profile.state || "",
      city: profile.city || "",
      website: profile.website || "",
      socialLink: profile.socialLink || "",
      logoUrl: profile.logoUrl || "",
      coverImageUrl: profile.coverImageUrl || "",
      verified: true,
    };

    const publicProducts = products.map((product) => ({
      id: product._id.toString(),
      type: product.type,
      name: product.name,
      category: product.category,
      description: product.description,
      priceMode: product.priceMode,
      price: product.price,
      imageUrl: product.imageUrl || "",
      hasVariants: Boolean(product.hasVariants),
      variants: (product.variants || []).map((variant) => ({
        attributes: variant.attributes || [],
        quantity: variant.quantity,
        imageUrl: variant.imageUrl || "",
      })),
    }));

    return res.status(200).json({
      success: true,
      store: publicStore,
      products: publicProducts,
    });

  } catch (error) {
    console.error("Public storefront error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load this storefront.",
    });
  }
};