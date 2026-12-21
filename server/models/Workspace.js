import mongoose from "mongoose";

const workspaceMemberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    role: {
      type: String,
      enum: ["owner", "admin", "member"],
      default: "member",
    },

    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    type: {
      type: String,
      enum: ["personal", "business"],
      required: true,
    },

    storeSlug: {
      type: String,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 50,
      default: null,
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    members: {
      type: [workspaceMemberSchema],
      default: [],
    },

    businessProfile: {
      businessName: {
        type: String,
        trim: true,
        maxlength: 150,
        default: "",
      },

      tagline: {
        type: String,
        trim: true,
        maxlength: 160,
        default: "",
      },

      industry: {
        type: String,
        trim: true,
        maxlength: 100,
        default: "",
      },

      businessType: {
        type: String,
        trim: true,
        maxlength: 100,
        default: "",
      },

      description: {
        type: String,
        trim: true,
        maxlength: 1500,
        default: "",
      },

      phone: {
        type: String,
        trim: true,
        maxlength: 30,
        default: "",
      },

      whatsappNumber: {
        type: String,
        trim: true,
        maxlength: 30,
        default: "",
      },

      contactEmail: {
        type: String,
        trim: true,
        lowercase: true,
        maxlength: 254,
        default: "",
      },

      state: {
        type: String,
        trim: true,
        maxlength: 80,
        default: "",
      },

      city: {
        type: String,
        trim: true,
        maxlength: 80,
        default: "",
      },

      website: {
        type: String,
        trim: true,
        maxlength: 300,
        default: "",
      },

      socialLink: {
        type: String,
        trim: true,
        maxlength: 300,
        default: "",
      },

      logoUrl: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: "",
      },

      coverImageUrl: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: "",
      },

      registrationNumber: {
        type: String,
        trim: true,
        maxlength: 100,
        default: "",
      },
    },

    // Legacy fields retained for compatibility.
    industry: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    businessType: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: "",
    },

    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "",
    },

    state: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },

    city: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },

    website: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },

    socialLink: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },

    registrationNumber: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

workspaceSchema.index({ owner: 1, type: 1 });

workspaceSchema.index(
  { storeSlug: 1 },
  {
    unique: true,
    partialFilterExpression: {
      storeSlug: { $type: "string" },
    },
    name: "unique_store_slug",
  }
);

const Workspace = mongoose.model("Workspace", workspaceSchema);

export default Workspace;