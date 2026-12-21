import bcrypt from "bcryptjs";

import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";
import Workspace from "../models/Workspace.js";

import {
  AUTH_COOKIE_NAME,
  authCookieOptions,
  clearAuthCookieOptions,
} from "../utils/authCookie.js";

const cleanText = (value, maxLength = 100) => {
  if (typeof value !== "string") return "";

  return value.trim().slice(0, maxLength);
};

const ensureDefaultWorkspace = async (user) => {
  const membershipFilter = {
    isActive: true,
    $or: [
      { owner: user._id },
      { "members.user": user._id },
    ],
  };

  let personalWorkspace = await Workspace.findOne({
    ...membershipFilter,
    type: "personal",
  }).sort({ createdAt: 1 });

  let createdPersonalWorkspace = false;

  if (!personalWorkspace) {
    personalWorkspace = await Workspace.create({
      name: `${user.name}'s Workspace`,
      type: "personal",
      owner: user._id,
      members: [
        {
          user: user._id,
          role: "owner",
        },
      ],
    });

    createdPersonalWorkspace = true;
  }

  // Keep a legacy business account's business workspace.
  if (user.accountType === "business") {
    const existingBusinessWorkspace = await Workspace.findOne({
      owner: user._id,
      type: "business",
      isActive: true,
    });

    if (!existingBusinessWorkspace) {
      await Workspace.create({
        name: `${user.name}'s Business`,
        type: "business",
        owner: user._id,
        members: [
          {
            user: user._id,
            role: "owner",
          },
        ],
        businessProfile: {
          industry: user.businessProfile?.industry || "",
          businessType: user.businessProfile?.businessType || "",
        },
      });
    }
  }

  let activeWorkspace = null;

  if (user.activeWorkspace) {
    activeWorkspace = await Workspace.findOne({
      _id: user.activeWorkspace,
      ...membershipFilter,
    });
  }

  // First-time Personal workspace creation becomes the default.
  if (!activeWorkspace || createdPersonalWorkspace) {
    activeWorkspace = personalWorkspace;
  }

  if (
    !user.activeWorkspace ||
    user.activeWorkspace.toString() !== activeWorkspace._id.toString()
  ) {
    user.activeWorkspace = activeWorkspace._id;
    await user.save();
  }

  return activeWorkspace;
};

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  accountType: user.accountType,
  role: user.role,
  isActive: user.isActive,
  activeWorkspaceId: user.activeWorkspace
    ? user.activeWorkspace.toString()
    : null,
});

// REGISTER
export const registerUser = async (req, res) => {
  try {
    const name = cleanText(req.body?.name);
    const email = cleanText(req.body?.email, 254).toLowerCase();
    const password = req.body?.password;
    const accountType = req.body?.accountType || "individual";

   if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required account details.",
      });
    }

    if (!["individual", "business"].includes(accountType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid account type.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters and no more than 72 UTF-8 bytes.",
      });
    }

    const existingUser = await User.findOne({ email }).select("_id");

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const profileInput =
      req.body?.profile && typeof req.body.profile === "object"
        ? req.body.profile
        : {};

    const businessInput =
      req.body?.businessProfile &&
      typeof req.body.businessProfile === "object"
        ? req.body.businessProfile
        : {};

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      accountType,
      role: "user",

      profile: {
        phone: cleanText(profileInput.phone, 30),
        state: cleanText(profileInput.state, 80),
        city: cleanText(profileInput.city, 80),
        skills: cleanText(profileInput.skills, 500),
      },

      businessProfile:
        accountType === "business"
          ? {
              industry: cleanText(businessInput.industry, 100),
              businessType: cleanText(businessInput.businessType, 100),
            }
          : undefined,
    });

    await ensureDefaultWorkspace(user);

    const token = generateToken(user._id);

    res.cookie(
      AUTH_COOKIE_NAME,
      token,
      authCookieOptions()
    );

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user: publicUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    console.error("Registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create your account.",
    });
  }
};


// LOGIN
export const loginUser = async (req, res) => {
  try {
    const email = cleanText(req.body?.email, 254).toLowerCase();
    const password = req.body?.password;

    if (!email || typeof password !== "string" || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const user = await User.findOne({ email }).select("+password");

    // Administrators must use the separate admin login.
    if (
      !user ||
      user.role === "admin" ||
      !user.isActive
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }


    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

      await ensureDefaultWorkspace(user);

    const token = generateToken(user._id);

    res.cookie(
      AUTH_COOKIE_NAME,
      token,
      authCookieOptions()
    );

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to log in.",
    });
  }
};


// LOGOUT
export const logoutUser = (req, res) => {
  res.clearCookie(
    AUTH_COOKIE_NAME,
    clearAuthCookieOptions()
  );

  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
};


// CURRENT USER
export const getCurrentUser = (req, res) => {
  if (req.user.role === "admin") {
    return res.status(403).json({
      success: false,
      message: "Administrators must use the admin dashboard.",
    });
  }

  return res.status(200).json({
    success: true,
    user: publicUser(req.user),
  });
};
