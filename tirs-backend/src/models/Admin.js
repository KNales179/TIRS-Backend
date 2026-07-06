// models/Admin.js

const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema(
  {
    admin_code: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    full_name: {
      type: String,
      required: true,
      trim: true,
    },

    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    email: {
      type: String,
      default: null,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"],
      default: "ADMIN",
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
    },

    must_change_password: {
      type: Boolean,
      default: true,
    },

    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  }
);

adminSchema.set("toJSON", {
  virtuals: true,
  transform(doc, ret) {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

adminSchema.statics.countAdmins = function () {
  return this.countDocuments();
};

adminSchema.statics.countSuperAdmins = function () {
  return this.countDocuments({ role: "SUPER_ADMIN" });
};

adminSchema.statics.findByUsername = function (username) {
  return this.findOne({
    username: String(username || "").trim(),
  });
};

adminSchema.statics.findPublicById = function (id) {
  return this.findById(id).select("-password");
};

adminSchema.statics.findByIdWithPassword = function (id) {
  return this.findById(id);
};

adminSchema.statics.findAll = function () {
  return this.find()
    .select("-password")
    .sort({ created_at: -1 });
};

adminSchema.statics.updatePassword = function (id, hashedPassword) {
  return this.updateOne(
    { _id: id },
    {
      password: hashedPassword,
      must_change_password: false,
    }
  );
};

adminSchema.statics.completeFirstLogin = function (id, data) {
  return this.updateOne(
    { _id: id },
    {
      username: data.username,
      full_name: data.full_name,
      email: data.email,
      password: data.password,
      must_change_password: false,
      status: "ACTIVE",
    }
  );
};

adminSchema.statics.updateProfile = function (id, data) {
  return this.updateOne(
    { _id: id },
    {
      username: data.username,
      full_name: data.full_name,
      email: data.email || null,
    }
  );
};

adminSchema.statics.updateOwnPassword = function (id, hashedPassword) {
  return this.updateOne(
    { _id: id },
    {
      password: hashedPassword,
    }
  );
};

module.exports = mongoose.model("Admin", adminSchema);