// models/Enforcer.js

const mongoose = require("mongoose");

function toId(value) {
  return value ? String(value) : null;
}

function mapEnforcer(doc) {
  if (!doc) return null;

  const item = doc.toObject ? doc.toObject({ virtuals: true }) : doc;

  return {
    id: toId(item._id),
    enforcer_code: item.enforcer_code,

    first_name: item.first_name,
    middle_name: item.middle_name,
    last_name: item.last_name,
    suffix: item.suffix,

    contact_number: item.contact_number,
    address: item.address,
    photo_url: item.photo_url,

    status: item.status,

    created_at: item.created_at,
    updated_at: item.updated_at,
  };
}

const enforcerSchema = new mongoose.Schema(
  {
    enforcer_code: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    first_name: {
      type: String,
      required: true,
      trim: true,
    },

    middle_name: {
      type: String,
      default: null,
      trim: true,
    },

    last_name: {
      type: String,
      required: true,
      trim: true,
    },

    suffix: {
      type: String,
      default: null,
      trim: true,
    },

    contact_number: {
      type: String,
      default: null,
      trim: true,
    },

    address: {
      type: String,
      default: null,
      trim: true,
    },

    photo_url: {
      type: String,
      default: null,
      trim: true,
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE", "SUSPENDED"],
      default: "ACTIVE",
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  }
);

enforcerSchema.set("toJSON", {
  virtuals: true,
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

enforcerSchema.statics.mapEnforcer = mapEnforcer;

enforcerSchema.statics.findAllRecords = async function () {
  const enforcers = await this.find().sort({ created_at: -1 });
  return enforcers.map(mapEnforcer);
};

enforcerSchema.statics.findRecordById = async function (id) {
  const enforcer = await this.findById(id);
  return mapEnforcer(enforcer);
};

enforcerSchema.statics.softDelete = function (id) {
  return this.updateOne(
    { _id: id },
    {
      status: "INACTIVE",
    }
  );
};

module.exports = mongoose.model("Enforcer", enforcerSchema, "enforcers");