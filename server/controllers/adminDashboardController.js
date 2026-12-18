import User from "../models/User.js";

// GET DASHBOARD STATISTICS
export const getAdminOverview = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Exclude administrator accounts from normal platform-user counts.
    const platformUsers = {
      role: { $ne: "admin" },
    };

    const [
      totalAccounts,
      activeAccounts,
      inactiveAccounts,
      individualAccounts,
      businessAccounts,
      instructorAccounts,
      adminAccounts,
      newAccountsLast30Days,
    ] = await Promise.all([
      User.countDocuments(platformUsers),

      User.countDocuments({
        ...platformUsers,
        isActive: true,
      }),

      User.countDocuments({
        ...platformUsers,
        isActive: false,
      }),

      User.countDocuments({
        ...platformUsers,
        accountType: "individual",
      }),

      User.countDocuments({
        ...platformUsers,
        accountType: "business",
      }),

      User.countDocuments({
        role: "instructor",
      }),

      User.countDocuments({
        role: "admin",
      }),

      User.countDocuments({
        ...platformUsers,
        createdAt: { $gte: thirtyDaysAgo },
      }),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalAccounts,
        activeAccounts,
        inactiveAccounts,
        individualAccounts,
        businessAccounts,
        instructorAccounts,
        adminAccounts,
        newAccountsLast30Days,
      },
    });
  } catch (error) {
    console.error("Admin overview error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve dashboard statistics.",
    });
  }
};


// GET ALL PLATFORM USERS
export const getAdminUsers = async (req, res) => {
  try {
    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
    );

    const search = String(req.query.search || "").trim();

    const filter = {
      role: { $ne: "admin" },
    };

    if (["individual", "business"].includes(req.query.accountType)) {
      filter.accountType = req.query.accountType;
    }

    if (["user", "instructor"].includes(req.query.role)) {
      filter.role = req.query.role;
    }

    if (req.query.status === "active") {
      filter.isActive = true;
    }

    if (req.query.status === "inactive") {
      filter.isActive = false;
    }

    if (search) {
      const safeSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const searchRegex = new RegExp(safeSearch, "i");

      filter.$or = [
        { name: searchRegex },
        { email: searchRegex },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("_id name email accountType role isActive createdAt")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,

      users,

      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin users error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve platform users.",
    });
  }
};