// validators/driverValidator.js

const { body } = require("express-validator");

const allowedClassifications = [
  "REGULAR",
  "SPECIAL",
  "COLORUM",
  "TEMPORARY",
];

const allowedStatuses = [
  "ACTIVE",
  "INACTIVE",
  "SUSPENDED",
];

const allowedGenders = [
  "Male",
  "Female",
  "Other",
  "male",
  "female",
  "other",
];

const createDriverValidator = [
  body("classification")
    .optional()
    .customSanitizer((value) => String(value).toUpperCase())
    .isIn(allowedClassifications)
    .withMessage("Invalid driver classification"),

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

  body("license_number")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 3 })
    .withMessage("License number is invalid"),

  body("gender")
    .optional({ nullable: true, checkFalsy: true })
    .isIn(allowedGenders)
    .withMessage("Invalid gender"),

  body("status")
    .optional()
    .customSanitizer((value) => String(value).toUpperCase())
    .isIn(allowedStatuses)
    .withMessage("Invalid driver status"),
];

const updateDriverValidator = [
  body("classification")
    .optional()
    .customSanitizer((value) => String(value).toUpperCase())
    .isIn(allowedClassifications)
    .withMessage("Invalid driver classification"),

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

  body("license_number")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 3 })
    .withMessage("License number is invalid"),

  body("gender")
    .optional({ nullable: true, checkFalsy: true })
    .isIn(allowedGenders)
    .withMessage("Invalid gender"),

  body("status")
    .optional()
    .customSanitizer((value) => String(value).toUpperCase())
    .isIn(allowedStatuses)
    .withMessage("Invalid driver status"),
];

module.exports = {
  createDriverValidator,
  updateDriverValidator,
};