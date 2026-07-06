// models/TodaOfficer.js

const mongoose = require("mongoose");

function toId(value) {
  return value ? String(value) : null;
}

function mapOfficer(doc) {
  if (!doc) return null;

  const item = doc.toObject ? doc.toObject({ virtuals: true }) : doc;

  return {
    id: toId(item._id),
    toda_id: toId(item.toda_id),
    position: item.position,
    full_name: item.full_name,
    contact_number: item.contact_number,
    address: item.address,
    status: item.status,
    created_at: item.created_at,
    updated_at: item.updated_at,
  };
}

const todaOfficerSchema = new mongoose.Schema(
  {
    toda_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Toda",
      required: true,
    },

    position: {
      type: String,
      enum: ["PRESIDENT", "VICE_PRESIDENT", "SECRETARY", "TREASURER", "OTHER"],
      default: "OTHER",
    },

    full_name: {
      type: String,
      required: true,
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

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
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

todaOfficerSchema.set("toJSON", {
  virtuals: true,
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

todaOfficerSchema.statics.mapOfficer = mapOfficer;

todaOfficerSchema.statics.findByTodaId = async function (todaId) {
  const officers = await this.find({ toda_id: todaId }).sort({ created_at: 1 });
  return officers.map(mapOfficer);
};

todaOfficerSchema.statics.deleteByTodaId = function (todaId, options = {}) {
  return this.deleteMany({ toda_id: todaId }, options);
};

module.exports = mongoose.model("TodaOfficer", todaOfficerSchema, "toda_officers");