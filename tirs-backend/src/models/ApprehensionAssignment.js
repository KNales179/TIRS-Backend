// models/ApprehensionAssignment.js

const mongoose = require("mongoose");

function toId(value) {
  if (!value) return null;
  if (typeof value === "object" && value._id) return String(value._id);
  return String(value);
}

function mapAssignment(doc) {
  if (!doc) return null;

  const item = doc.toObject ? doc.toObject({ virtuals: true }) : doc;

  const admin =
    item.admin_id && typeof item.admin_id === "object" && item.admin_id._id
      ? item.admin_id
      : null;

  return {
    id: toId(item._id),
    apprehension_id: toId(item.apprehension_id),
    admin_id: toId(item.admin_id),
    notes: item.notes,
    assigned_at: item.assigned_at,

    admin_name: admin?.full_name || null,
    admin_role: admin?.role || null,

    created_at: item.created_at,
    updated_at: item.updated_at,
  };
}

const apprehensionAssignmentSchema = new mongoose.Schema(
  {
    apprehension_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Apprehension",
      required: true,
    },

    admin_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },

    notes: {
      type: String,
      default: null,
      trim: true,
    },

    assigned_at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  }
);

apprehensionAssignmentSchema.index(
  {
    apprehension_id: 1,
    admin_id: 1,
  },
  {
    unique: true,
  }
);

apprehensionAssignmentSchema.statics.createAssignment = function (
  data,
  options = {}
) {
  return this.findOneAndUpdate(
    {
      apprehension_id: data.apprehension_id,
      admin_id: data.admin_id,
    },
    {
      $setOnInsert: {
        apprehension_id: data.apprehension_id,
        admin_id: data.admin_id,
        assigned_at: new Date(),
      },
      $set: {
        notes: data.notes || null,
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
      session: options.session,
    }
  );
};

apprehensionAssignmentSchema.statics.findByApprehensionId = async function (
  apprehensionId
) {
  const rows = await this.find({ apprehension_id: apprehensionId })
    .populate("admin_id", "full_name role")
    .sort({ assigned_at: 1 });

  return rows.map(mapAssignment);
};

apprehensionAssignmentSchema.statics.countByApprehensionId = function (
  apprehensionId,
  options = {}
) {
  return this.countDocuments(
    { apprehension_id: apprehensionId },
    options
  );
};

apprehensionAssignmentSchema.statics.findByApprehensionAndAdmin = function (
  apprehensionId,
  adminId,
  options = {}
) {
  return this.findOne(
    {
      apprehension_id: apprehensionId,
      admin_id: adminId,
    },
    null,
    options
  );
};

module.exports = mongoose.model(
  "ApprehensionAssignment",
  apprehensionAssignmentSchema,
  "apprehension_assignments"
);