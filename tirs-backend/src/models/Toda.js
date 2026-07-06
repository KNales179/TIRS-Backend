// models/Toda.js

const mongoose = require("mongoose");

function toId(value) {
  return value ? String(value) : null;
}

function mapToda(doc) {
  if (!doc) return null;

  const item = doc.toObject ? doc.toObject({ virtuals: true }) : doc;

  return {
    id: toId(item._id),
    toda_code: item.toda_code,
    name: item.name,
    barangay: item.barangay,
    status: item.status,
    created_by_admin_id: toId(item.created_by_admin_id),
    created_at: item.created_at,
    updated_at: item.updated_at,
  };
}

const todaSchema = new mongoose.Schema(
  {
    toda_code: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    barangay: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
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

todaSchema.set("toJSON", {
  virtuals: true,
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

todaSchema.statics.mapToda = mapToda;

todaSchema.statics.findAllRecords = async function () {
  const todas = await this.find().sort({ barangay: 1, name: 1 });
  return todas.map(mapToda);
};

todaSchema.statics.findRecordById = async function (id) {
  const toda = await this.findById(id);
  return mapToda(toda);
};

todaSchema.statics.softDelete = function (id) {
  return this.updateOne(
    { _id: id },
    {
      status: "INACTIVE",
    }
  );
};

module.exports = mongoose.model("Toda", todaSchema, "todas");