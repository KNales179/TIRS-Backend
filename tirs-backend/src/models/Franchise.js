// models/Franchise.js

const mongoose = require("mongoose");

const franchiseSchema = new mongoose.Schema(
  {
    franchise_code: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    driver_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
      required: true,
    },

    franchise_number: {
      type: String,
      required: true,
      trim: true,
    },

    franchise_type: {
      type: String,
      enum: ["REGULAR", "SPECIAL"],
      default: "REGULAR",
    },

    toda_name: {
      type: String,
      default: null,
      trim: true,
    },

    route_area: {
      type: String,
      default: null,
      trim: true,
    },

    registration_date: {
      type: Date,
      default: null,
    },

    expiry_date: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ["ACTIVE", "EXPIRED", "SUSPENDED"],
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

franchiseSchema.set("toJSON", {
  virtuals: true,
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

franchiseSchema.statics.softDelete = function (id) {
  return this.updateOne(
    { _id: id },
    {
      status: "SUSPENDED",
    }
  );
};

module.exports = mongoose.model("Franchise", franchiseSchema, "franchises");