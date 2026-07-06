// models/AuditLog.js

const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    admin_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },

    module_name: {
      type: String,
      default: null,
      trim: true,
    },

    action_type: {
      type: String,
      default: null,
      trim: true,
    },

    record_id: {
      type: String,
      default: null,
      trim: true,
    },

    description: {
      type: String,
      default: null,
      trim: true,
    },

    ip_address: {
      type: String,
      default: null,
      trim: true,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  }
);

auditLogSchema.set("toJSON", {
  virtuals: true,
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

auditLogSchema.statics.findAll = async function () {
  const logs = await this.find()
    .populate("admin_id", "full_name")
    .sort({ created_at: -1 });

  return logs.map((log) => {
    const item = log.toObject({ virtuals: true });

    return {
      ...item,
      id: String(item._id),
      admin_name: item.admin_id?.full_name || null,
    };
  });
};

module.exports = mongoose.model("AuditLog", auditLogSchema, "audit_logs");