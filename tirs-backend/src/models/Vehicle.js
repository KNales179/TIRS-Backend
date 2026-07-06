// models/Vehicle.js

const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema(
  {
    vehicle_code: {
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

    franchise_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Franchise",
      default: null,
    },

    plate_number: {
      type: String,
      default: null,
      trim: true,
    },

    motor_number: {
      type: String,
      default: null,
      trim: true,
    },

    chassis_number: {
      type: String,
      default: null,
      trim: true,
    },

    model_make: {
      type: String,
      default: null,
      trim: true,
    },

    color: {
      type: String,
      default: null,
      trim: true,
    },

    status: {
      type: String,
      enum: ["REGISTERED", "UNREGISTERED", "COLORUM", "IMPOUNDED", "INACTIVE"],
      default: "UNREGISTERED",
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  }
);

vehicleSchema.set("toJSON", {
  virtuals: true,
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

vehicleSchema.statics.findByDriverId = function (driverId) {
  return this.find({
    driver_id: driverId,
  }).sort({ created_at: -1 });
};

vehicleSchema.statics.softDelete = function (id) {
  return this.updateOne(
    { _id: id },
    {
      status: "INACTIVE",
    }
  );
};

module.exports = mongoose.model("Vehicle", vehicleSchema, "vehicles");