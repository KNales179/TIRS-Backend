// validators/apprehensionValidator.js

const { body, param } = require("express-validator");

const validViolatorTypes = [
  "REGISTERED_DRIVER",
  "COLORUM",
  "UNREGISTERED_PERSON",
];

const validStatuses = [
  "NEW",
  "ON_PROCESS",
  "PAID",
  "SETTLED",
  "DONE",
  "CANCELLED",
  "DISPUTED",
];

const validPaymentMethods = [
  "CASH",
  "GCASH",
  "BANK_TRANSFER",
  "OTHER",
];

function mongoIdParam(name) {
  return param(name)
    .isMongoId()
    .withMessage(`${name} must be a valid MongoDB ID`);
}

const commonApprehensionFields = [
  body("driver_id")
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage("Driver ID must be a valid MongoDB ID"),

  body("vehicle_id")
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage("Vehicle ID must be a valid MongoDB ID"),

  body("unregistered_name")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("unregistered_contact")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("unregistered_address")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("apprehension_date")
    .notEmpty()
    .withMessage("Apprehension date is required")
    .isISO8601()
    .withMessage("Apprehension date must be a valid date"),

  body("location")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("violator_type")
    .optional()
    .isIn(validViolatorTypes)
    .withMessage("Invalid violator type"),

  body("violation_type_ids")
    .isArray({ min: 1 })
    .withMessage("At least one violation type is required"),

  body("violation_type_ids.*")
    .isMongoId()
    .withMessage("Each violation type ID must be a valid MongoDB ID"),

  body("enforcer_ids")
    .isArray({ min: 1 })
    .withMessage("At least one enforcer is required"),

  body("enforcer_ids.*")
    .isMongoId()
    .withMessage("Each enforcer ID must be a valid MongoDB ID"),

  body("commission_rate")
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage("Commission rate must be a valid number"),

  body("status")
    .optional()
    .isIn(validStatuses)
    .withMessage("Invalid apprehension status"),

  body("remarks")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),
];

const createApprehensionValidator = [
  ...commonApprehensionFields,
];

const updateApprehensionValidator = [
  mongoIdParam("id"),
  ...commonApprehensionFields,
];

const apprehensionIdValidator = [
  mongoIdParam("id"),
];

const driverApprehensionsValidator = [
  mongoIdParam("driverId"),
];

const enforcerApprehensionsValidator = [
  mongoIdParam("enforcerId"),
];

const startProcessingValidator = [
  mongoIdParam("id"),

  body("notes")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),
];

const recordPaymentValidator = [
  mongoIdParam("id"),

  body("amount_paid")
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage("Amount paid must be a valid amount"),

  body("payment_method")
    .optional()
    .isIn(validPaymentMethods)
    .withMessage("Invalid payment method"),

  body("or_number")
    .trim()
    .notEmpty()
    .withMessage("OR number is required"),

  body("paid_at")
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage("Paid date must be a valid date"),

  body("remarks")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),
];

const settleApprehensionValidator = [
  mongoIdParam("id"),

  body("release_vehicle")
    .optional()
    .isBoolean()
    .withMessage("release_vehicle must be true or false"),

  body("remarks")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),
];

const impoundVehicleValidator = [
  mongoIdParam("id"),

  body("remarks")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),
];

const cancelApprehensionValidator = [
  mongoIdParam("id"),

  body("reason")
    .trim()
    .notEmpty()
    .withMessage("Cancellation reason is required"),
];

const disputeApprehensionValidator = [
  mongoIdParam("id"),

  body("reason")
    .trim()
    .notEmpty()
    .withMessage("Dispute reason is required"),
];

module.exports = {
  createApprehensionValidator,
  updateApprehensionValidator,
  apprehensionIdValidator,
  driverApprehensionsValidator,
  enforcerApprehensionsValidator,
  startProcessingValidator,
  recordPaymentValidator,
  settleApprehensionValidator,
  impoundVehicleValidator,
  cancelApprehensionValidator,
  disputeApprehensionValidator,
};