const mongoose = require("mongoose");

function toId(value) {
  if (!value) return null;
  if (typeof value === "object" && value._id) return String(value._id);
  return String(value);
}

function mapUpload(doc) {
  if (!doc) return null;

  const item = doc.toObject ? doc.toObject({ virtuals: true }) : doc;

  return {
    id: toId(item._id),

    file_url: item.file_url,
    secure_url: item.secure_url,
    public_id: item.public_id,
    resource_type: item.resource_type,

    original_name: item.original_name,
    file_type: item.file_type,
    file_size: item.file_size,

    category: item.category,
    related_type: item.related_type,
    related_id: toId(item.related_id),

    uploaded_by: toId(item.uploaded_by),

    created_at: item.created_at,
    updated_at: item.updated_at,
  };
}

const uploadSchema = new mongoose.Schema(
  {
    file_url: {
      type: String,
      required: true,
      trim: true,
    },

    secure_url: {
      type: String,
      required: true,
      trim: true,
    },

    public_id: {
      type: String,
      required: true,
      trim: true,
    },

    resource_type: {
      type: String,
      enum: ["image", "raw", "video"],
      default: "raw",
    },

    original_name: {
      type: String,
      required: true,
      trim: true,
    },

    file_type: {
      type: String,
      required: true,
      trim: true,
    },

    file_size: {
      type: Number,
      default: 0,
    },

    category: {
      type: String,
      enum: [
        "PROFILE_PHOTO",
        "PAYMENT_RECEIPT",
        "APPREHENSION_DOCUMENT",
        "TRANSACTION_DOCUMENT",
        "DRIVER_DOCUMENT",
        "ENFORCER_DOCUMENT",
        "RELEASE_SLIP",
        "ORDER_OF_PAYMENT",
        "OTHER",
      ],
      default: "OTHER",
    },

    related_type: {
      type: String,
      enum: [
        "ADMIN",
        "DRIVER",
        "ENFORCER",
        "APPREHENSION",
        "TRANSACTION",
        "VEHICLE",
        "FRANCHISE",
      ],
      required: true,
    },

    related_id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    uploaded_by: {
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

uploadSchema.statics.mapUpload = mapUpload;

uploadSchema.statics.findByRelatedRecord = async function ({
  related_type,
  related_id,
  category,
}) {
  const filter = {
    related_type,
    related_id,
  };

  if (category) {
    filter.category = category;
  }

  const rows = await this.find(filter).sort({ created_at: -1 });

  return rows.map(mapUpload);
};

uploadSchema.statics.findRecordById = async function (id) {
  const row = await this.findById(id);
  return mapUpload(row);
};

module.exports = mongoose.model("Upload", uploadSchema, "uploads");