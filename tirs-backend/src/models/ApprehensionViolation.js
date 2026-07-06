// models/ApprehensionViolation.js

const mongoose = require("mongoose");
const ViolationType = require("./ViolationType");

function toId(value) {
  if (!value) return null;
  if (typeof value === "object" && value._id) return String(value._id);
  return String(value);
}

function mapViolation(doc) {
  if (!doc) return null;

  const item = doc.toObject ? doc.toObject({ virtuals: true }) : doc;

  const violationType =
    item.violation_type_id &&
    typeof item.violation_type_id === "object" &&
    item.violation_type_id._id
      ? item.violation_type_id
      : null;

  return {
    id: toId(item._id),
    apprehension_id: toId(item.apprehension_id),
    violation_type_id: toId(item.violation_type_id),

    penalty_amount: item.penalty_amount,
    remarks: item.remarks,

    violation_code: violationType?.violation_code || null,
    name: violationType?.name || null,
    group_name: violationType?.group_name || null,
    offense_level: violationType?.offense_level || null,

    created_at: item.created_at,
    updated_at: item.updated_at,
  };
}

const apprehensionViolationSchema = new mongoose.Schema(
  {
    apprehension_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Apprehension",
      required: true,
    },

    violation_type_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ViolationType",
      required: true,
    },

    penalty_amount: {
      type: Number,
      default: 0,
    },

    remarks: {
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

apprehensionViolationSchema.statics.createManyFromViolationTypeIds = async function (
  apprehensionId,
  violationTypeIds,
  options = {}
) {
  if (!Array.isArray(violationTypeIds) || violationTypeIds.length === 0) {
    throw new Error("At least one violation type is required");
  }

  const uniqueIds = [
    ...new Set(violationTypeIds.map((id) => String(id)).filter(Boolean)),
  ];

  if (uniqueIds.length === 0) {
    throw new Error("Invalid violation type selection");
  }

  const invalidId = uniqueIds.find((id) => !mongoose.isValidObjectId(id));

  if (invalidId) {
    throw new Error("One or more selected violation types are invalid");
  }

  const violationTypes = await ViolationType.find({
    _id: { $in: uniqueIds },
    status: "ACTIVE",
  }).session(options.session || null);

  if (violationTypes.length !== uniqueIds.length) {
    throw new Error("One or more selected violation types are invalid or inactive");
  }

  const docs = violationTypes.map((item) => ({
    apprehension_id: apprehensionId,
    violation_type_id: item._id,
    penalty_amount: item.penalty_amount || 0,
    remarks: null,
  }));

  const result = await this.insertMany(docs, {
    session: options.session,
  });

  const totalPenalty = violationTypes.reduce(
    (sum, item) => sum + Number(item.penalty_amount || 0),
    0
  );

  return {
    result,
    totalPenalty,
    violationTypes,
  };
};

apprehensionViolationSchema.statics.findByApprehensionId = async function (
  apprehensionId
) {
  const rows = await this.find({ apprehension_id: apprehensionId })
    .populate("violation_type_id")
    .sort({ created_at: 1 });

  return rows.map(mapViolation);
};

apprehensionViolationSchema.statics.deleteByApprehensionId = function (
  apprehensionId,
  options = {}
) {
  return this.deleteMany(
    { apprehension_id: apprehensionId },
    options
  );
};

module.exports = mongoose.model(
  "ApprehensionViolation",
  apprehensionViolationSchema,
  "apprehension_violations"
);