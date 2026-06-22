const SystemSetting = require("../models/SystemSetting");
const AuditLog = require("../models/AuditLog");

function getAdminId(req) {
  return req.user?.id || req.admin?.id || req.userId || null;
}

exports.getCommissionRate = async (req, res, next) => {
  try {
    const setting = await SystemSetting.findByKey("apprehension_commission_rate");

    res.status(200).json({
      success: true,
      data: {
        commission_rate: Number(setting?.setting_value || 0),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateCommissionRate = async (req, res, next) => {
  try {
    const adminId = getAdminId(req);
    const commissionRate = Number(req.body.commission_rate || 0);

    await SystemSetting.upsert({
      setting_key: "apprehension_commission_rate",
      setting_value: String(commissionRate),
      description:
        "Default incentive/commission rate used for apprehension enforcer commission.",
      updated_by_admin_id: adminId,
    });

    await AuditLog.create({
      admin_id: adminId,
      module_name: "SETTINGS",
      action_type: "UPDATE_COMMISSION_RATE",
      description: `Updated apprehension commission rate to ${commissionRate}`,
    });

    res.status(200).json({
      success: true,
      message: "Commission rate updated successfully",
      data: {
        commission_rate: commissionRate,
      },
    });
  } catch (err) {
    next(err);
  }
};