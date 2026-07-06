// controllers/systemSettingController.js

const SystemSetting = require("../models/SystemSetting");
const AuditService = require("../services/auditService");

function getAdminId(req) {
  return req.user?.id || req.admin?.id || req.userId || null;
}

exports.getCommissionRate = async (req, res, next) => {
  try {
    const setting = await SystemSetting.findByKey(
      "apprehension_commission_rate"
    );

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

    if (!Number.isFinite(commissionRate) || commissionRate < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid commission rate",
      });
    }

    await SystemSetting.upsert({
      setting_key: "apprehension_commission_rate",
      setting_value: String(commissionRate),
      description:
        "Default incentive/commission rate used for apprehension enforcer commission.",
      updated_by_admin_id: adminId,
    });

    await AuditService.log({
      userId: adminId,
      action: "UPDATE_COMMISSION_RATE",
      module: "SETTINGS",
      recordId: "apprehension_commission_rate",
      description: `Updated apprehension commission rate to ${commissionRate}`,
      ipAddress: req.ip,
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