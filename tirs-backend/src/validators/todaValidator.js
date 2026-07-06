// validators/todaValidator.js

const { body, param } = require("express-validator");

const validPositions = [
  "PRESIDENT",
  "VICE_PRESIDENT",
  "SECRETARY",
  "TREASURER",
  "OTHER",
];

const validStatuses = ["ACTIVE", "INACTIVE"];

const officerValidators = [
  body("officers")
    .optional()
    .isArray()
    .withMessage("Officers must be an array"),

  body("officers.*.position")
    .optional()
    .isIn(validPositions)
    .withMessage("Invalid officer position"),

  body("officers.*.full_name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Officer full name is required"),

  body("officers.*.contact_number")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 20 })
    .withMessage("Officer contact number must not exceed 20 characters"),

  body("officers.*.address")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("officers.*.status")
    .optional()
    .isIn(validStatuses)
    .withMessage("Invalid officer status"),
];

const memberValidators = [
  body("members")
    .optional()
    .isArray()
    .withMessage("Members must be an array"),

  body("members.*.full_name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Member full name is required"),

  body("members.*.contact_number")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 20 })
    .withMessage("Member contact number must not exceed 20 characters"),

  body("members.*.address")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("members.*.driver_id")
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage("Member driver ID must be a valid MongoDB ID"),

  body("members.*.status")
    .optional()
    .isIn(validStatuses)
    .withMessage("Invalid member status"),
];

exports.createTodaValidator = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("TODA name is required")
    .isLength({ max: 255 })
    .withMessage("TODA name must not exceed 255 characters"),

  body("barangay")
    .trim()
    .notEmpty()
    .withMessage("Barangay is required")
    .isLength({ max: 255 })
    .withMessage("Barangay must not exceed 255 characters"),

  body("status")
    .optional()
    .isIn(validStatuses)
    .withMessage("Invalid TODA status"),

  ...officerValidators,
  ...memberValidators,
];

exports.updateTodaValidator = [
  param("id")
    .isMongoId()
    .withMessage("TODA ID must be a valid MongoDB ID"),

  body("name")
    .trim()
    .notEmpty()
    .withMessage("TODA name is required")
    .isLength({ max: 255 })
    .withMessage("TODA name must not exceed 255 characters"),

  body("barangay")
    .trim()
    .notEmpty()
    .withMessage("Barangay is required")
    .isLength({ max: 255 })
    .withMessage("Barangay must not exceed 255 characters"),

  body("status")
    .optional()
    .isIn(validStatuses)
    .withMessage("Invalid TODA status"),

  ...officerValidators,
  ...memberValidators,
];

exports.addTodaMemberValidator = [
  param("id")
    .isMongoId()
    .withMessage("TODA ID must be a valid MongoDB ID"),

  body("full_name")
    .trim()
    .notEmpty()
    .withMessage("Member full name is required")
    .isLength({ max: 255 })
    .withMessage("Member full name must not exceed 255 characters"),

  body("contact_number")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 20 })
    .withMessage("Contact number must not exceed 20 characters"),

  body("address")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  body("driver_id")
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage("Driver ID must be a valid MongoDB ID"),

  body("status")
    .optional()
    .isIn(validStatuses)
    .withMessage("Invalid member status"),
];