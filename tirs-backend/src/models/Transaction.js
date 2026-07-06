// models/Transaction.js

const mongoose = require("mongoose");

function toId(value) {
  if (!value) return null;
  if (typeof value === "object" && value._id) return String(value._id);
  return String(value);
}

function mapTransaction(doc) {
  if (!doc) return null;

  const item = doc.toObject ? doc.toObject({ virtuals: true }) : doc;

  const apprehension =
    item.apprehension_id &&
    typeof item.apprehension_id === "object" &&
    item.apprehension_id._id
      ? item.apprehension_id
      : null;

  const admin =
    item.created_by_admin_id &&
    typeof item.created_by_admin_id === "object" &&
    item.created_by_admin_id._id
      ? item.created_by_admin_id
      : null;

  return {
    id: toId(item._id),
    transaction_code: item.transaction_code,
    apprehension_id: toId(item.apprehension_id),

    amount_paid: item.amount_paid,
    payment_method: item.payment_method,
    or_number: item.or_number,
    action_taken: item.action_taken,
    remarks: item.remarks,
    paid_at: item.paid_at,

    created_by_admin_id: toId(item.created_by_admin_id),

    ticket_number: apprehension?.ticket_number || null,
    created_by: admin?.full_name || null,

    created_at: item.created_at,
    updated_at: item.updated_at,
  };
}

const transactionSchema = new mongoose.Schema(
  {
    transaction_code: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    apprehension_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Apprehension",
      required: true,
    },

    amount_paid: {
      type: Number,
      default: 0,
    },

    payment_method: {
      type: String,
      enum: ["CASH", "GCASH", "BANK_TRANSFER", "OTHER"],
      default: "CASH",
    },

    or_number: {
      type: String,
      default: null,
      trim: true,
    },

    action_taken: {
      type: String,
      default: null,
      trim: true,
    },

    remarks: {
      type: String,
      default: null,
      trim: true,
    },

    paid_at: {
      type: Date,
      default: Date.now,
    },

    created_by_admin_id: {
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

transactionSchema.statics.findAll = async function () {
  const rows = await this.find()
    .populate("apprehension_id", "ticket_number")
    .populate("created_by_admin_id", "full_name")
    .sort({ created_at: -1 });

  return rows.map(mapTransaction);
};

transactionSchema.statics.findRecordById = async function (id) {
  const row = await this.findById(id)
    .populate("apprehension_id", "ticket_number")
    .populate("created_by_admin_id", "full_name");

  return mapTransaction(row);
};

transactionSchema.statics.findByApprehensionId = async function (apprehensionId) {
  const rows = await this.find({ apprehension_id: apprehensionId })
    .populate("created_by_admin_id", "full_name")
    .sort({ created_at: -1 });

  return rows.map(mapTransaction);
};

transactionSchema.statics.hasPaymentByApprehensionId = async function (
  apprehensionId,
  options = {}
) {
  const row = await this.findOne(
    {
      apprehension_id: apprehensionId,
      action_taken: "PAYMENT_RECORDED",
    },
    null,
    options
  );

  return !!row;
};

module.exports = mongoose.model("Transaction", transactionSchema, "transactions");