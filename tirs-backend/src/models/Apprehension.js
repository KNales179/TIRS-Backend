// models/Apprehension.js

const mongoose = require("mongoose");
const Vehicle = require("./Vehicle");

function toId(value) {
  if (!value) return null;
  if (typeof value === "object" && value._id) return String(value._id);
  return String(value);
}

function fullName(person = {}) {
  return [
    person.first_name,
    person.middle_name,
    person.last_name,
    person.suffix,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
}

function mapApprehension(doc) {
  if (!doc) return null;

  const item = doc.toObject ? doc.toObject({ virtuals: true }) : doc;

  const driver =
    item.driver_id && typeof item.driver_id === "object" && item.driver_id._id
      ? item.driver_id
      : null;

  const vehicle =
    item.vehicle_id && typeof item.vehicle_id === "object" && item.vehicle_id._id
      ? item.vehicle_id
      : null;

  return {
    id: toId(item._id),
    apprehension_code: item.apprehension_code,
    ticket_number: item.ticket_number,

    driver_id: toId(item.driver_id),
    vehicle_id: toId(item.vehicle_id),

    unregistered_name: item.unregistered_name,
    unregistered_contact: item.unregistered_contact,
    unregistered_address: item.unregistered_address,

    apprehension_date: item.apprehension_date,
    location: item.location,
    violator_type: item.violator_type,

    total_penalty: item.total_penalty,
    commission_rate: item.commission_rate,

    status: item.status,
    remarks: item.remarks,

    created_by_admin_id: toId(item.created_by_admin_id),

    driver_name: driver ? fullName(driver) : item.unregistered_name || null,
    classification: driver?.classification || null,
    plate_number: vehicle?.plate_number || null,

    created_at: item.created_at,
    updated_at: item.updated_at,
  };
}

const apprehensionSchema = new mongoose.Schema(
  {
    apprehension_code: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    ticket_number: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    driver_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
      default: null,
    },

    vehicle_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      default: null,
    },

    unregistered_name: {
      type: String,
      default: null,
      trim: true,
    },

    unregistered_contact: {
      type: String,
      default: null,
      trim: true,
    },

    unregistered_address: {
      type: String,
      default: null,
      trim: true,
    },

    apprehension_date: {
      type: Date,
      required: true,
    },

    location: {
      type: String,
      default: null,
      trim: true,
    },

    violator_type: {
      type: String,
      enum: ["REGISTERED_DRIVER", "COLORUM", "UNREGISTERED_PERSON"],
      default: "REGISTERED_DRIVER",
    },

    total_penalty: {
      type: Number,
      default: 0,
    },

    commission_rate: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: [
        "NEW",
        "ON_PROCESS",
        "PAID",
        "SETTLED",
        "DONE",
        "CANCELLED",
        "DISPUTED",
      ],
      default: "NEW",
    },

    remarks: {
      type: String,
      default: null,
      trim: true,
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

apprehensionSchema.set("toJSON", {
  virtuals: true,
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

apprehensionSchema.statics.mapApprehension = mapApprehension;

apprehensionSchema.statics.findAllRecords = async function () {
  const rows = await this.find()
    .populate("driver_id")
    .populate("vehicle_id")
    .sort({ created_at: -1 });

  return rows.map(mapApprehension);
};

apprehensionSchema.statics.findRecordById = async function (id) {
  const row = await this.findById(id)
    .populate("driver_id")
    .populate("vehicle_id");

  return mapApprehension(row);
};

apprehensionSchema.statics.findByDriverId = async function (driverId) {
  const vehicles = await Vehicle.find({ driver_id: driverId }).select("_id");

  const vehicleIds = vehicles.map((vehicle) => vehicle._id);

  const rows = await this.find({
    $or: [
      { driver_id: driverId },
      { vehicle_id: { $in: vehicleIds } },
    ],
  })
    .populate("driver_id")
    .populate("vehicle_id")
    .sort({ apprehension_date: -1 });

  return rows.map(mapApprehension);
};

apprehensionSchema.statics.updateStatus = function (id, status, options = {}) {
  return this.updateOne(
    { _id: id },
    { status },
    options
  );
};

apprehensionSchema.statics.updateTotals = function (id, data, options = {}) {
  return this.updateOne(
    { _id: id },
    {
      total_penalty: data.total_penalty || 0,
      commission_rate: data.commission_rate || 0,
    },
    options
  );
};

apprehensionSchema.statics.updateRecord = function (id, data, options = {}) {
  return this.updateOne(
    { _id: id },
    {
      driver_id: data.driver_id || null,
      vehicle_id: data.vehicle_id || null,

      unregistered_name: data.unregistered_name || null,
      unregistered_contact: data.unregistered_contact || null,
      unregistered_address: data.unregistered_address || null,

      apprehension_date: data.apprehension_date,
      location: data.location || null,
      violator_type: data.violator_type || "REGISTERED_DRIVER",

      total_penalty: data.total_penalty || 0,
      commission_rate: data.commission_rate || 0,
      remarks: data.remarks || null,
    },
    options
  );
};

module.exports = mongoose.model(
  "Apprehension",
  apprehensionSchema,
  "apprehensions"
);