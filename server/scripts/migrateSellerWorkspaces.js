import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";

import connectDatabase from "../config/database.js";

import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import SellerApplication from "../models/SellerApplication.js";

const APPLY_CHANGES = process.argv.includes("--apply");

const missingWorkspace = {
  $or: [
    { workspace: { $exists: false } },
    { workspace: null },
  ],
};

const getBusinessWorkspace = async (user, application) => {
  let workspace = await Workspace.findOne({
    owner: user._id,
    type: "business",
    isActive: true,
  }).sort({ createdAt: 1 });

  if (workspace) {
    return workspace;
  }

  workspace = await Workspace.create({
    name: application.businessName || `${user.name}'s Business`,

    type: "business",

    owner: user._id,

    members: [
      {
        user: user._id,
        role: "owner",
      },
    ],

    businessProfile: {
      businessName: application.businessName,
      industry: application.industry,
      businessType: application.businessType,
    },
  });

  console.log(
    `Created business workspace for ${user.email}`
  );

  return workspace;
};

const runMigration = async () => {
  await connectDatabase();

  const applications = await SellerApplication.find(
    missingWorkspace
  ).select("_id user businessName status");

  const total = applications.length;

  let existingWorkspaces = 0;
  let workspacesToCreate = 0;
  let missingUsers = 0;

  for (const application of applications) {
    const user = await User.findById(application.user);

    if (!user) {
      missingUsers++;
      continue;
    }

    const workspace = await Workspace.findOne({
      owner: user._id,
      type: "business",
      isActive: true,
    });

    if (workspace) {
      existingWorkspaces++;
    } else {
      workspacesToCreate++;
    }
  }

  console.log("\nSELLER WORKSPACE MIGRATION");
  console.log("--------------------------------");

  console.log(`Applications without workspace: ${total}`);
  console.log(`Existing business workspaces: ${existingWorkspaces}`);
  console.log(`Business workspaces to create: ${workspacesToCreate}`);
  console.log(`Applications with missing users: ${missingUsers}`);

  if (!APPLY_CHANGES) {
    console.log("\nDRY RUN ONLY. No database records changed.");

    console.log(
      "Back up MongoDB and review the results before using --apply."
    );

    return;
  }

  let updated = 0;
  let skipped = 0;

  for (const application of applications) {
    const user = await User.findById(application.user);

    if (!user) {
      console.warn(
        `Skipping application with missing user: ${application._id}`
      );

      skipped++;
      continue;
    }

    const workspace = await getBusinessWorkspace(
      user,
      application
    );

    const result = await SellerApplication.updateOne(
      {
        _id: application._id,
        ...missingWorkspace,
      },
      {
        $set: {
          workspace: workspace._id,
        },
      }
    );

    updated += result.modifiedCount || 0;

    // Preserve approved business information.
    if (application.status === "approved") {
      Object.assign(workspace.businessProfile, {
        businessName: application.businessName,
      });

      await workspace.save();
    }
  }

  const remaining = await SellerApplication.countDocuments(
    missingWorkspace
  );

  console.log("\nMIGRATION RESULTS");
  console.log("--------------------------------");

  console.log(`Applications assigned: ${updated}`);
  console.log(`Skipped applications: ${skipped}`);
  console.log(`Applications remaining: ${remaining}`);

  // Update database indexes only after every application has a workspace.
  if (remaining === 0) {
    const indexes = await SellerApplication.collection.indexes();

    const oldUserIndex = indexes.find(
      (index) =>
        index.key?.user === 1 &&
        Object.keys(index.key).length === 1 &&
        index.unique === true
    );

    if (oldUserIndex) {
      await SellerApplication.collection.dropIndex(
        oldUserIndex.name
      );

      console.log("Removed old unique user index.");
    }

    await SellerApplication.collection.createIndex(
      { workspace: 1 },
      {
        unique: true,
        name: "workspace_1",
      }
    );

    console.log("Created unique workspace index.");
  } else {
    console.log(
      "Workspace uniqueness index was not changed because some records still need migration."
    );
  }

  console.log("\nMigration finished.");
};

runMigration()
  .catch((error) => {
    console.error("Seller migration failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });