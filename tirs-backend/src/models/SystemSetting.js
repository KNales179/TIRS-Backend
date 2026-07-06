// models/SystemSetting.js

const mongoose = require("mongoose");

const systemSettingSchema = new mongoose.Schema(
  {
    setting_key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    setting_value: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: null,
      trim: true,
    },

    updated_by_admin_id: {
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

systemSettingSchema.set("toJSON", {
  virtuals: true,
  transform(doc, ret) {
    ret.id = String(ret._id);
    delete ret.__v;
    return ret;
  },
});

systemSettingSchema.statics.findByKey = function (key) {
  return this.findOne({
    setting_key: key,
  });
};

systemSettingSchema.statics.upsert = function (data) {
  return this.findOneAndUpdate(
    {
      setting_key: data.setting_key,
    },
    {
      setting_key: data.setting_key,
      setting_value: data.setting_value,
      description: data.description || null,
      updated_by_admin_id: data.updated_by_admin_id || null,
    },
    {
      upsert: true,
      new: true,
      runValidators: true,
    }
  );
};

module.exports = mongoose.model(
  "SystemSetting",
  systemSettingSchema,
  "system_settings"
);