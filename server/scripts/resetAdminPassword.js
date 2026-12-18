import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import connectDatabase from "../config/database.js";
import User from "../models/User.js";

dotenv.config();

const resetAdminPassword = async () => {
  try {
    const email = process.env.ADMIN_EMAIL
      ?.trim()
      .toLowerCase();

    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required.");
    }

    if (
      password.length < 12 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      throw new Error(
        "Password must be at least 12 characters and no more than 72 UTF-8 bytes."
      );
    }

    await connectDatabase();

    const admin = await User.findOne({ email }).select("+password");

    if (!admin || admin.role !== "admin") {
      throw new Error(
        "No administrator account found with the configured ADMIN_EMAIL."
      );
    }

    admin.password = await bcrypt.hash(password, 12);

    await admin.save();

    console.log("Admin password successfully updated.");
    console.log("Admin email:", admin.email);
  } catch (error) {
    console.error("Password reset failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

resetAdminPassword();