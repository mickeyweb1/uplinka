import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";

import connectDatabase from "../config/database.js";

import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import Product from "../models/Product.js";
import Campaign from "../models/Campaign.js";
import CampaignApplication from "../models/CampaignApplication.js";

const APPLY_CHANGES = process.argv.includes("--apply");

const missingWorkspace = {
  $or: [
    { workspace: { $exists: false } },
    { workspace: null },
  ],
};

const getBusinessWorkspace = async (userId) => {
  let workspace = await Workspace.findOne({
    owner: userId,
    type: "business",
    isActive: true,
  }).sort({ createdAt: 1 });

  if (workspace) return workspace;

  const user = await User.findById(userId).select(
    "_id name businessProfile"
  );

  if (!user) return null;

  workspace = await Workspace.create({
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

  console.log(
    `Created business workspace for user ${user._id}`
  );

  return workspace;
};

const runMigration = async () => {
  await connectDatabase();

  const missingProducts = await Product.countDocuments(
    missingWorkspace
  );

  const missingCampaigns = await Campaign.countDocuments(
    missingWorkspace
  );

  const missingApplications =
    await CampaignApplication.countDocuments(missingWorkspace);

  const productOwners = await Product.distinct(
    "owner",
    missingWorkspace
  );

  const campaignOwners = await Campaign.distinct(
    "owner",
    missingWorkspace
  );

  const ownerIds = [
    ...new Set(
      [...productOwners, ...campaignOwners]
        .filter(Boolean)
        .map((id) => id.toString())
    ),
  ];

  console.log("\nWORKSPACE OWNERSHIP MIGRATION");
  console.log("--------------------------------");
  console.log(`Products without workspace: ${missingProducts}`);
  console.log(`Campaigns without workspace: ${missingCampaigns}`);
  console.log(
    `Applications without workspace: ${missingApplications}`
  );
  console.log(`Business owners to process: ${ownerIds.length}`);

  if (!APPLY_CHANGES) {
    console.log("\nDRY RUN ONLY. No database records were changed.");
    console.log(
      "After reviewing the counts and backing up MongoDB, run with --apply to migrate."
    );

    return;
  }

  const workspaceByOwner = new Map();

  let productsUpdated = 0;
  let campaignsUpdated = 0;
  let applicationsUpdated = 0;
  let skippedRecords = 0;

  // 1. Assign existing products to the owner's original business workspace.
  for (const ownerId of ownerIds) {
    const workspace = await getBusinessWorkspace(ownerId);

    if (!workspace) {
      console.warn(`Skipping missing user: ${ownerId}`);
      skippedRecords += 1;
      continue;
    }

    workspaceByOwner.set(ownerId, workspace);

    const result = await Product.updateMany(
      {
        owner: ownerId,
        ...missingWorkspace,
      },
      {
        $set: {
          workspace: workspace._id,
        },
      }
    );

    productsUpdated += result.modifiedCount || 0;
  }

  // 2. Assign existing campaigns to the workspace of their product.
  const legacyCampaigns = await Campaign.find(
    missingWorkspace
  ).select("_id owner product");

  for (const campaign of legacyCampaigns) {
    let targetWorkspace = null;

    const product = await Product.findOne({
      _id: campaign.product,
      owner: campaign.owner,
    }).select("workspace");

    if (product?.workspace) {
      targetWorkspace = await Workspace.findOne({
        _id: product.workspace,
        type: "business",
        isActive: true,
        $or: [
          { owner: campaign.owner },
          { "members.user": campaign.owner },
        ],
      });
    }

    if (!targetWorkspace) {
      targetWorkspace =
        workspaceByOwner.get(campaign.owner.toString()) ||
        await getBusinessWorkspace(campaign.owner);
    }

    if (!targetWorkspace) {
      console.warn(
        `Skipping campaign without a valid workspace: ${campaign._id}`
      );

      skippedRecords += 1;
      continue;
    }

    const result = await Campaign.updateOne(
      {
        _id: campaign._id,
        ...missingWorkspace,
      },
      {
        $set: {
          workspace: targetWorkspace._id,
        },
      }
    );

    campaignsUpdated += result.modifiedCount || 0;
  }

  // 3. Give existing promoter applications the campaign's workspace.
  const legacyApplications = await CampaignApplication.find(
    missingWorkspace
  ).select("_id campaign");

  for (const application of legacyApplications) {
    const campaign = await Campaign.findById(
      application.campaign
    ).select("workspace");

    if (!campaign?.workspace) {
      skippedRecords += 1;
      continue;
    }

    const result = await CampaignApplication.updateOne(
      {
        _id: application._id,
        ...missingWorkspace,
      },
      {
        $set: {
          workspace: campaign.workspace,
        },
      }
    );

    applicationsUpdated += result.modifiedCount || 0;
  }

  const remainingProducts = await Product.countDocuments(
    missingWorkspace
  );

  const remainingCampaigns = await Campaign.countDocuments(
    missingWorkspace
  );

  const remainingApplications =
    await CampaignApplication.countDocuments(missingWorkspace);

  console.log("\nMIGRATION RESULTS");
  console.log("--------------------------------");
  console.log(`Products assigned: ${productsUpdated}`);
  console.log(`Campaigns assigned: ${campaignsUpdated}`);
  console.log(`Applications assigned: ${applicationsUpdated}`);
  console.log(`Skipped records: ${skippedRecords}`);

  console.log("\nRECORDS STILL WITHOUT WORKSPACES");
  console.log(`Products: ${remainingProducts}`);
  console.log(`Campaigns: ${remainingCampaigns}`);
  console.log(`Applications: ${remainingApplications}`);

  console.log("\nMigration finished.");
};

runMigration()
  .catch((error) => {
    console.error("Workspace migration failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
