// validators/enforcerValidator.js
const { body } = require("express-validator");

const allowedStatuses = ["ACTIVE", "INACTIVE", "SUSPENDED"];

const createEnforcerValidator = [
  body("first_name")
    .trim()
    .notEmpty()
    .withMessage("First name is required"),

  body("middle_name")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("last_name")
    .trim()
    .notEmpty()
    .withMessage("Last name is required"),

  body("suffix")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("contact_number")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 7 })
    .withMessage("Contact number is too short"),

  body("address")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("photo_url")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("status")
    .optional()
    .customSanitizer((value) => String(value).toUpperCase())
    .isIn(allowedStatuses)
    .withMessage("Invalid enforcer status"),
];

const updateEnforcerValidator = [
  body("first_name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("First name cannot be empty"),

  body("middle_name")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("last_name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Last name cannot be empty"),

  body("suffix")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("contact_number")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 7 })
    .withMessage("Contact number is too short"),

  body("address")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("photo_url")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("status")
    .optional()
    .customSanitizer((value) => String(value).toUpperCase())
    .isIn(allowedStatuses)
    .withMessage("Invalid enforcer status"),
];

module.exports = {
  createEnforcerValidator,
  updateEnforcerValidator,
};