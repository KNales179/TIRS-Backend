// models/Driver.js

const mongoose = require("mongoose");
const Vehicle = require("./Vehicle");
const Franchise = require("./Franchise");

function toId(value) {
  return value ? String(value) : null;
}

function computeClassification(vehicles, franchiseMap) {
  const franchises = vehicles
    .map((vehicle) => franchiseMap.get(toId(vehicle.franchise_id)))
    .filter(Boolean);

  if (franchises.some((f) => f.franchise_type === "SPECIAL")) {
    return "SPECIAL";
  }

  if (franchises.length > 0) {
    return "REGULAR";
  }

  return "COLORUM";
}

function mapDriverBase(driverDoc, vehicles = [], franchiseMap = new Map()) {
  const driver = driverDoc.toObject({ virtuals: true });

  const computedClassification = computeClassification(vehicles, franchiseMap);

  return {
    id: toId(driver._id),
    driver_code: driver.driver_code,
    classification: computedClassification || driver.classification,

    operator_name: driver.operator_name,

    first_name: driver.first_name,
    middle_name: driver.middle_name,
    last_name: driver.last_name,
    suffix: driver.suffix,

    birth_date: driver.birth_date,
    gender: driver.gender,

    contact_number: driver.contact_number,
    address: driver.address,

    license_number: driver.license_number,
    license_expiry: driver.license_expiry,

    photo_url: driver.photo_url,
    status: driver.status,

    created_at: driver.created_at,
    updated_at: driver.updated_at,
  };
}

const driverSchema = new mongoose.Schema(
  {
    driver_code: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    classification: {
      type: String,
      enum: ["REGULAR", "SPECIAL", "COLORUM", "TEMPORARY"],
      default: "REGULAR",
    },

    operator_name: {
      type: String,
      default: null,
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

    birth_date: {
      type: Date,
      default: null,
    },

    gender: {
      type: String,
      enum: ["Male", "Female", "Other", "male", "female", "other", null],
      default: null,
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

    license_number: {
      type: String,
      default: null,
      trim: true,
    },

    license_expiry: {
      type: Date,
      default: null,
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

driverSchema.set("toJSON", {
  virtuals: true,
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

driverSchema.statics.findAllDetailed = async function () {
  const drivers = await this.find({
    status: { $ne: "INACTIVE" },
  }).sort({ created_at: -1 });

  const results = [];

  for (const driver of drivers) {
    const detailed = await this.findDetailedById(driver._id);
    if (detailed) results.push(detailed);
  }

  return results;
};

driverSchema.statics.findDetailedById = async function (id) {
  const driverDoc = await this.findById(id);

  if (!driverDoc) return null;

  const vehicles = await Vehicle.find({
    driver_id: driverDoc._id,
  }).sort({ created_at: 1 });

  const franchiseIds = vehicles
    .map((vehicle) => vehicle.franchise_id)
    .filter(Boolean);

  const franchises = await Franchise.find({
    _id: { $in: franchiseIds },
  });

  const franchiseMap = new Map(
    franchises.map((franchise) => [toId(franchise._id), franchise])
  );

  const driver = mapDriverBase(driverDoc, vehicles, franchiseMap);

  driver.vehicles = vehicles.map((vehicle) => ({
    id: toId(vehicle._id),
    vehicle_code: vehicle.vehicle_code,
    driver_id: toId(vehicle.driver_id),
    franchise_id: toId(vehicle.franchise_id),

    plateNo: vehicle.plate_number,
    motor: vehicle.motor_number,
    engine: vehicle.motor_number,
    chassis: vehicle.chassis_number,
    modelMake: vehicle.model_make,
    color: vehicle.color,
    status: vehicle.status,

    violations: [],
  }));

  driver.franchises = vehicles
    .filter((vehicle) => vehicle.franchise_id)
    .map((vehicle) => {
      const franchise = franchiseMap.get(toId(vehicle.franchise_id));

      if (!franchise) return null;

      return {
        id: toId(franchise._id),
        vehicle_id: toId(vehicle._id),
        number: franchise.franchise_number,
        franchise_type: franchise.franchise_type,
        toda_name: franchise.toda_name,
        route_area: franchise.route_area,
        registration_date: franchise.registration_date,
        expiry_date: franchise.expiry_date,
        status: franchise.status,
      };
    })
    .filter(Boolean);

  return driver;
};

driverSchema.statics.softDelete = function (id) {
  return this.updateOne(
    { _id: id },
    {
      status: "INACTIVE",
    }
  );
};

module.exports = mongoose.model("Driver", driverSchema, "drivers");