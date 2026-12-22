
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import connectDatabase from "../config/database.js";

import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import SellerApplication from "../models/SellerApplication.js";

const args = process.argv.slice(2);
const APPLY_CHANGES = args.includes("--apply");

const missingWorkspace = {
  $or: [
    { workspace: { $exists: false } },
    { workspace: null },
  ],
};

// Optional explicit mapping:
// --map=APPLICATION_ID:WORKSPACE_ID
const manualMappings = new Map();

for (const arg of args.filter((item) => item.startsWith("--map="))) {
  const value = arg.slice("--map=".length);
  const [applicationId, workspaceId] = value.split(":");

  if (
    !mongoose.isValidObjectId(applicationId) ||
    !mongoose.isValidObjectId(workspaceId)
  ) {
    throw new Error(`Invalid mapping argument: ${arg}`);
  }

  manualMappings.set(applicationId, workspaceId);
}

const normalizeName = (value) =>
  String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const getWorkspaceName = (workspace) =>
  workspace.businessProfile?.businessName ||
  workspace.name ||
  "Unnamed business";

const findWorkspaceMapping = async (application) => {
  const user = await User.findById(application.user)
    .select("name email");

  if (!user) {
    return {
      application,
      user: null,
      workspace: null,
      reason: "The application owner could not be found.",
      candidates: [],
    };
  }

  const candidates = await Workspace.find({
    owner: user._id,
    type: "business",
    isActive: true,
  }).select("name owner type businessProfile");

  if (!candidates.length) {
    return {
      application,
      user,
      workspace: null,
      reason: "The user has no active business workspace.",
      candidates,
    };
  }

  const explicitWorkspaceId = manualMappings.get(
    application._id.toString()
  );

  let selectedWorkspace = null;

  if (explicitWorkspaceId) {
    selectedWorkspace = candidates.find(
      (workspace) =>
        workspace._id.toString() === explicitWorkspaceId
    );

    if (!selectedWorkspace) {
      return {
        application,
        user,
        workspace: null,
        reason: "The manually selected workspace does not belong to this user.",
        candidates,
      };
    }
  } else {
    const applicationName = normalizeName(
      application.businessName
    );

    const matches = candidates.filter((workspace) => {
      return [
        workspace.name,
        workspace.businessProfile?.businessName,
      ].some(
        (name) => normalizeName(name) === applicationName
      );
    });

    if (matches.length === 1) {
      selectedWorkspace = matches[0];
    } else if (matches.length > 1) {
      return {
        application,
        user,
        workspace: null,
        reason: "More than one business workspace matches this business name.",
        candidates,
      };
    } else if (candidates.length === 1) {
      selectedWorkspace = candidates[0];
    } else {
      return {
        application,
        user,
        workspace: null,
        reason: "Multiple workspaces exist and none matches the application name exactly.",
        candidates,
      };
    }
  }

  const existingApplication = await SellerApplication.findOne({
    workspace: selectedWorkspace._id,
    _id: { $ne: application._id },
  }).select("_id businessName status");

  if (existingApplication) {
    return {
      application,
      user,
      workspace: null,
      reason:
        `The selected workspace already has an application: ${existingApplication._id}`,
      candidates,
    };
  }

  return {
    application,
    user,
    workspace: selectedWorkspace,
    reason: "",
    candidates,
  };
};

const printPlan = (plan) => {
  const { application, user, workspace, candidates, reason } = plan;

  console.log("\n----------------------------------------");
  console.log(`Application ID: ${application._id}`);
  console.log(`Business name: ${application.businessName}`);
  console.log(`Application status: ${application.status}`);
  console.log(`Owner: ${user?.name || "Unknown"}`);
  console.log(`Email: ${user?.email || "Unknown"}`);

  console.log("\nBusiness workspaces:");

  for (const candidate of candidates) {
    const selected =
      workspace &&
      candidate._id.toString() === workspace._id.toString();

    console.log(
      `${selected ? "  [MATCH]" : "  [OPTION]"} ` +
      `${candidate._id} — ${getWorkspaceName(candidate)}`
    );

    console.log(`    Workspace name: ${candidate.name}`);
  }

  if (workspace) {
    console.log(
      `\nSuggested assignment: ${workspace._id}`
    );
  } else {
    console.log(`\nNEEDS MANUAL MAPPING: ${reason}`);
  }
};

const migrateIndexes = async () => {
  const missingCount = await SellerApplication.countDocuments(
    missingWorkspace
  );

  if (missingCount > 0) {
    throw new Error(
      `${missingCount} seller application(s) still have no workspace.`
    );
  }

  const duplicates = await SellerApplication.aggregate([
    {
      $match: {
        workspace: { $type: "objectId" },
      },
    },
    {
      $group: {
        _id: "$workspace",
        count: { $sum: 1 },
        applicationIds: { $push: "$_id" },
      },
    },
    {
      $match: {
        count: { $gt: 1 },
      },
    },
  ]);

  if (duplicates.length > 0) {
    console.error("\nDuplicate applications found for these workspaces:");

    for (const duplicate of duplicates) {
      console.error(
        duplicate._id,
        duplicate.applicationIds
      );
    }

    throw new Error(
      "Resolve duplicate workspace applications before changing indexes."
    );
  }

  const collection = SellerApplication.collection;
  let indexes = await collection.indexes();

  const oldUserIndexes = indexes.filter(
    (index) =>
      index.unique === true &&
      index.key?.user === 1 &&
      Object.keys(index.key).length === 1
  );

  for (const index of oldUserIndexes) {
    await collection.dropIndex(index.name);
    console.log(`Removed old unique index: ${index.name}`);
  }

  indexes = await collection.indexes();

  const workspaceIndex = indexes.find(
    (index) =>
      index.key?.workspace === 1 &&
      Object.keys(index.key).length === 1
  );

  if (workspaceIndex && workspaceIndex.unique !== true) {
    await collection.dropIndex(workspaceIndex.name);
    console.log(`Removed old non-unique index: ${workspaceIndex.name}`);
  }

  indexes = await collection.indexes();

  const uniqueWorkspaceIndex = indexes.find(
    (index) =>
      index.unique === true &&
      index.key?.workspace === 1 &&
      Object.keys(index.key).length === 1
  );

  if (!uniqueWorkspaceIndex) {
    await collection.createIndex(
      { workspace: 1 },
      {
        unique: true,
        name: "workspace_1",
      }
    );

    console.log("Created unique workspace index.");
  } else {
    console.log("Unique workspace index already exists.");
  }
};

const runMigration = async () => {
  await connectDatabase();

  console.log("\nSELLER APPLICATION MIGRATION");
  console.log("----------------------------------------");
  console.log(`Database: ${mongoose.connection.name}`);
  console.log(`Mode: ${APPLY_CHANGES ? "APPLY" : "DRY RUN"}`);

  const indexes = await SellerApplication.collection.indexes();

  console.log("\nCurrent seller application indexes:");

  for (const index of indexes) {
    console.log({
      name: index.name,
      key: index.key,
      unique: Boolean(index.unique),
    });
  }

  const applications = await SellerApplication.find(
    missingWorkspace
  ).select("_id user businessName status");

  console.log(
    `\nApplications without workspace: ${applications.length}`
  );

  const plans = [];

  for (const application of applications) {
    const plan = await findWorkspaceMapping(application);
    plans.push(plan);
    printPlan(plan);
  }

  const usedMappings = new Set(
    applications.map((application) =>
      application._id.toString()
    )
  );

  for (const applicationId of manualMappings.keys()) {
    if (!usedMappings.has(applicationId)) {
      throw new Error(
        `Manual mapping refers to an application that does not need migration: ${applicationId}`
      );
    }
  }

  const unresolved = plans.filter(
    (plan) => !plan.workspace
  );

  const assignedWorkspaceIds = plans
    .filter((plan) => plan.workspace)
    .map((plan) => plan.workspace._id.toString());

  if (
    new Set(assignedWorkspaceIds).size !==
    assignedWorkspaceIds.length
  ) {
    throw new Error(
      "Two applications are mapped to the same workspace."
    );
  }

  console.log("\n----------------------------------------");
  console.log(`Applications to migrate: ${plans.length}`);
  console.log(`Unresolved mappings: ${unresolved.length}`);

  if (!APPLY_CHANGES) {
    console.log("\nDRY RUN COMPLETE. No database records changed.");

    if (unresolved.length > 0) {
      console.log(
        "\nUse an explicit mapping for unresolved applications:"
      );

      for (const plan of unresolved) {
        console.log(
          `npm run migrate:seller-workspaces -- --map=${plan.application._id}:WORKSPACE_ID --apply`
        );
      }
    } else {
      console.log(
        "\nAll application mappings are unambiguous."
      );

      console.log(
        "After reviewing the output, use --apply to migrate them and update the indexes."
      );
    }

    return;
  }

  if (unresolved.length > 0) {
    throw new Error(
      "Migration stopped. Resolve all workspace mappings first. No changes were made."
    );
  }

  for (const plan of plans) {
    const result = await SellerApplication.updateOne(
      {
        _id: plan.application._id,
        ...missingWorkspace,
      },
      {
        $set: {
          workspace: plan.workspace._id,
        },
      }
    );

    if (result.modifiedCount !== 1) {
      throw new Error(
        `Could not safely assign application ${plan.application._id}.`
      );
    }

    // Restore approved application information to its correct business.
    if (plan.application.status === "approved") {
      const profile =
        plan.workspace.businessProfile?.toObject
          ? plan.workspace.businessProfile.toObject()
          : plan.workspace.businessProfile || {};

      plan.workspace.businessProfile = {
        ...profile,
        businessName: plan.application.businessName,
        businessType: plan.application.businessType,
        industry: plan.application.industry,
        description: plan.application.description,
        phone: plan.application.phone,
        state: plan.application.state,
        city: plan.application.city,
        website: plan.application.website,
        socialLink: plan.application.socialLink,
        registrationNumber: plan.application.registrationNumber,
      };

      await plan.workspace.save();
    }

    console.log(
      `Assigned application ${plan.application._id} to ${plan.workspace.name}`
    );
  }

  await migrateIndexes();

  console.log("\nMIGRATION COMPLETED SUCCESSFULLY.");
  console.log(
    "Each business workspace can now have its own seller application."
  );
};

runMigration()
  .catch((error) => {
    console.error("\nSELLER MIGRATION FAILED:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
