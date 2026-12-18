import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import connectDatabase from "../config/database.js";
import User from "../models/User.js";

dotenv.config();

const resetAdminPassword = async () => {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error(
        "ADMIN_EMAIL and ADMIN_PASSWORD must exist in .env"
      );
    }

    if (
      password.length < 12 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      throw new Error(
        "Admin password must be at least 12 characters and no more than 72 UTF-8 bytes."
      );
    }

    await connectDatabase();

    const admin = await User.findOne({ email }).select("+password");

    if (!admin) {
      throw new Error(
        "Administrator not found. Check ADMIN_EMAIL."
      );
    }

    if (admin.role !== "admin") {
      throw new Error(
        "This account is not an administrator. No changes made."
      );
    }

    admin.password = await bcrypt.hash(password, 12);

    await admin.save();

    console.log("Administrator password updated successfully.");
    console.log(`Admin email: ${admin.email}`);
  } catch (error) {
    console.error("Password reset failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

resetAdminPassword();