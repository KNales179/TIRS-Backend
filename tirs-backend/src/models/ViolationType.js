const mongoose = require("mongoose");

const violationTypeSchema = new mongoose.Schema(
  {
    violation_code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    group_name: {
      type: String,
      default: null,
      trim: true,
    },

    offense_level: {
      type: Number,
      default: 1,
      min: 1,
    },

    penalty_amount: {
      type: Number,
      default: 0,
      min: 0,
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

violationTypeSchema.set("toJSON", {
  virtuals: true,
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

violationTypeSchema.statics.findAll = function () {
  return this.find().sort({ violation_code: 1 });
};

violationTypeSchema.statics.findByCode = function (code) {
  return this.findOne({
    violation_code: String(code || "").trim(),
  });
};

violationTypeSchema.statics.softDelete = function (id) {
  return this.updateOne(
    { _id: id },
    {
      status: "INACTIVE",
    }
  );
};

module.exports = mongoose.model("ViolationType", violationTypeSchema);