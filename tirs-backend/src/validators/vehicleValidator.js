const { body } = require("express-validator");

const allowedVehicleStatuses = [
  "REGISTERED",
  "UNREGISTERED",
  "COLORUM",
  "IMPOUNDED",
  "INACTIVE",
];

const allowedFranchiseTypes = ["REGULAR", "SPECIAL"];

const createVehicleValidator = [
  body("plate_number").trim().notEmpty().withMessage("Plate number is required"),
  body("motor_number").trim().notEmpty().withMessage("Motor number is required"),
  body("model_make").trim().notEmpty().withMessage("Model/Make is required"),

  body("chassis_number").optional({ nullable: true, checkFalsy: true }).trim(),
  body("color").optional({ nullable: true, checkFalsy: true }).trim(),

  body("status")
    .optional()
    .customSanitizer((value) => String(value).toUpperCase())
    .isIn(allowedVehicleStatuses)
    .withMessage("Invalid vehicle status"),

  body("franchise_number").optional({ nullable: true, checkFalsy: true }).trim(),

  body("franchise_type")
    .optional()
    .customSanitizer((value) => String(value).toUpperCase())
    .isIn(allowedFranchiseTypes)
    .withMessage("Invalid franchise type"),

  body("toda_name").optional({ nullable: true, checkFalsy: true }).trim(),
];

const updateVehicleValidator = [
  body("plate_number").optional().trim().notEmpty().withMessage("Plate number cannot be empty"),
  body("motor_number").optional().trim().notEmpty().withMessage("Motor number cannot be empty"),
  body("model_make").optional().trim().notEmpty().withMessage("Model/Make cannot be empty"),

  body("chassis_number").optional({ nullable: true, checkFalsy: true }).trim(),
  body("color").optional({ nullable: true, checkFalsy: true }).trim(),

  body("status")
    .optional()
    .customSanitizer((value) => String(value).toUpperCase())
    .isIn(allowedVehicleStatuses)
    .withMessage("Invalid vehicle status"),
];

const createFranchiseValidator = [
  body("franchise_number")
    .trim()
    .notEmpty()
    .withMessage("Franchise number is required"),

  body("franchise_type")
    .optional()
    .customSanitizer((value) => String(value).toUpperCase())
    .isIn(allowedFranchiseTypes)
    .withMessage("Invalid franchise type"),

  body("toda_name").optional({ nullable: true, checkFalsy: true }).trim(),
  body("route_area").optional({ nullable: true, checkFalsy: true }).trim(),
  body("registration_date").optional({ nullable: true, checkFalsy: true }),
  body("expiry_date").optional({ nullable: true, checkFalsy: true }),
];

const updateFranchiseValidator = [
  body("franchise_number")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Franchise number cannot be empty"),

  body("franchise_type")
    .optional()
    .customSanitizer((value) => String(value).toUpperCase())
    .isIn(allowedFranchiseTypes)
    .withMessage("Invalid franchise type"),

  body("toda_name").optional({ nullable: true, checkFalsy: true }).trim(),
  body("route_area").optional({ nullable: true, checkFalsy: true }).trim(),
  body("registration_date").optional({ nullable: true, checkFalsy: true }),
  body("expiry_date").optional({ nullable: true, checkFalsy: true }),

  body("status")
    .optional()
    .customSanitizer((value) => String(value).toUpperCase())
    .isIn(["ACTIVE", "EXPIRED", "SUSPENDED"])
    .withMessage("Invalid franchise status"),
];

module.exports = {
  createVehicleValidator,
  updateVehicleValidator,
  createFranchiseValidator,
  updateFranchiseValidator,
};