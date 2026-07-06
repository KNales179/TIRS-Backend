// models/TodaMember.js

const mongoose = require("mongoose");

function toId(value) {
  return value ? String(value) : null;
}

function mapMember(doc) {
  if (!doc) return null;

  const item = doc.toObject ? doc.toObject({ virtuals: true }) : doc;

  return {
    id: toId(item._id),
    toda_id: toId(item.toda_id),
    full_name: item.full_name,
    contact_number: item.contact_number,
    address: item.address,
    driver_id: toId(item.driver_id),
    status: item.status,
    created_at: item.created_at,
    updated_at: item.updated_at,
  };
}

const todaMemberSchema = new mongoose.Schema(
  {
    toda_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Toda",
      required: true,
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

    driver_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
      default: null,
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

todaMemberSchema.set("toJSON", {
  virtuals: true,
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

todaMemberSchema.statics.mapMember = mapMember;

todaMemberSchema.statics.findByTodaId = async function (todaId) {
  const members = await this.find({ toda_id: todaId }).sort({ full_name: 1 });
  return members.map(mapMember);
};

todaMemberSchema.statics.deleteByTodaId = function (todaId, options = {}) {
  return this.deleteMany({ toda_id: todaId }, options);
};

todaMemberSchema.statics.softDelete = function (id, options = {}) {
  return this.updateOne(
    { _id: id },
    {
      status: "INACTIVE",
    },
    options
  );
};

module.exports = mongoose.model("TodaMember", todaMemberSchema, "toda_members");