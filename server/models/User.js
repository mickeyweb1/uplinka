import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    password: {
      type: String,
      required: true,
      select: false,
    },

    accountType: {
      type: String,
      enum: ["individual", "business"],
      default: "individual",
    },
    activeWorkspace: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Workspace",
  default: null,
},

    role: {
      type: String,
      enum: ["user", "admin", "instructor"],
      default: "user",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    profile: {
      phone: { type: String, trim: true, maxlength: 30 },
      state: { type: String, trim: true, maxlength: 80 },
      city: { type: String, trim: true, maxlength: 80 },
      skills: { type: String, trim: true, maxlength: 500 },
    },

    businessProfile: {
      industry: { type: String, trim: true, maxlength: 100 },
      businessType: { type: String, trim: true, maxlength: 100 },
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export default User;
