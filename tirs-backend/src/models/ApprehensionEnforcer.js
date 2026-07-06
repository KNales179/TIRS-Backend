// models/ApprehensionEnforcer.js

const mongoose = require("mongoose");
const Enforcer = require("./Enforcer");

function toId(value) {
  if (!value) return null;
  if (typeof value === "object" && value._id) return String(value._id);
  return String(value);
}

function fullName(person = {}) {
  return [
    person.first_name,
    person.middle_name,
    person.last_name,
    person.suffix,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
}

function mapEnforcerLink(doc) {
  if (!doc) return null;

  const item = doc.toObject ? doc.toObject({ virtuals: true }) : doc;

  const enforcer =
    item.enforcer_id &&
    typeof item.enforcer_id === "object" &&
    item.enforcer_id._id
      ? item.enforcer_id
      : null;

  return {
    id: toId(item._id),
    apprehension_id: toId(item.apprehension_id),
    enforcer_id: toId(item.enforcer_id),
    commission_share: item.commission_share,

    enforcer_name: enforcer ? fullName(enforcer) : null,
    enforcer_code: enforcer?.enforcer_code || null,

    created_at: item.created_at,
    updated_at: item.updated_at,
  };
}

const apprehensionEnforcerSchema = new mongoose.Schema(
  {
    apprehension_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Apprehension",
      required: true,
    },

    enforcer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Enforcer",
      required: true,
    },

    commission_share: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  }
);

apprehensionEnforcerSchema.statics.createManyFromEnforcerIds = async function (
  apprehensionId,
  enforcerIds,
  totalCommission,
  options = {}
) {
  if (!Array.isArray(enforcerIds) || enforcerIds.length === 0) {
    throw new Error("At least one enforcer is required");
  }

  const uniqueIds = [
    ...new Set(enforcerIds.map((id) => String(id)).filter(Boolean)),
  ];

  if (uniqueIds.length === 0) {
    throw new Error("Invalid enforcer selection");
  }

  const invalidId = uniqueIds.find((id) => !mongoose.isValidObjectId(id));

  if (invalidId) {
    throw new Error("One or more selected enforcers are invalid");
  }

  const enforcers = await Enforcer.find({
    _id: { $in: uniqueIds },
    status: "ACTIVE",
  }).session(options.session || null);

  if (enforcers.length !== uniqueIds.length) {
    throw new Error("One or more selected enforcers are invalid or inactive");
  }

  const commissionShare = Number(totalCommission || 0) / uniqueIds.length;

  const docs = uniqueIds.map((enforcerId) => ({
    apprehension_id: apprehensionId,
    enforcer_id: enforcerId,
    commission_share: commissionShare,
  }));

  const result = await this.insertMany(docs, {
    session: options.session,
  });

  return {
    result,
    commissionShare,
    enforcerIds: uniqueIds,
  };
};

apprehensionEnforcerSchema.statics.findByApprehensionId = async function (
  apprehensionId
) {
  const rows = await this.find({ apprehension_id: apprehensionId })
    .populate("enforcer_id")
    .sort({ created_at: 1 });

  return rows.map(mapEnforcerLink);
};

apprehensionEnforcerSchema.statics.findByEnforcerId = function (enforcerId) {
  return this.find({ enforcer_id: enforcerId }).sort({ created_at: -1 });
};

apprehensionEnforcerSchema.statics.deleteByApprehensionId = function (
  apprehensionId,
  options = {}
) {
  return this.deleteMany(
    { apprehension_id: apprehensionId },
    options
  );
};

module.exports = mongoose.model(
  "ApprehensionEnforcer",
  apprehensionEnforcerSchema,
  "apprehension_enforcers"
);