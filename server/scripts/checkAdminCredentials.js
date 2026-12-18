import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import connectDatabase from "../config/database.js";
import User from "../models/User.js";

dotenv.config();

const checkAdminCredentials = async () => {
  try {
    const configuredEmail = process.env.ADMIN_EMAIL
      ?.trim()
      .toLowerCase();

    const configuredPassword = process.env.ADMIN_PASSWORD;

    if (!configuredEmail) {
      throw new Error("ADMIN_EMAIL is missing from your .env file.");
    }

    if (!configuredPassword) {
      throw new Error("ADMIN_PASSWORD is missing from your .env file.");
    }

    await connectDatabase();

    const admins = await User.find({ role: "admin" })
      .select("+password");

    if (admins.length === 0) {
      console.log("No administrator accounts found in MongoDB.");
      return;
    }

    console.log("\nADMIN ACCOUNT CHECK\n");

    for (const admin of admins) {
      const emailMatches = admin.email === configuredEmail;

      let passwordMatches = null;

      if (emailMatches) {
        passwordMatches = await bcrypt.compare(
          configuredPassword,
          admin.password
        );
      }

      console.log("------------------------------");
      console.log("Name:", admin.name);
      console.log("Email:", admin.email);
      console.log("Active:", admin.isActive);

      console.log(
        "Matches ADMIN_EMAIL:",
        emailMatches ? "YES" : "NO"
      );

      console.log(
        "ADMIN_PASSWORD matches database:",
        passwordMatches === null
          ? "NOT CHECKED"
          : passwordMatches
            ? "YES"
            : "NO"
      );
    }

    console.log("\nCHECK COMPLETED.");
  } catch (error) {
    console.error("Admin check failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

checkAdminCredentials();