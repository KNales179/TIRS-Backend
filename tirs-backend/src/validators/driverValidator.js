    const { body } = require("express-validator");

const createDriverValidator = [
  body("first_name")
    .notEmpty()
    .withMessage("First name is required"),

  body("last_name")
    .notEmpty()
    .withMessage("Last name is required"),

  body("contact_number")
    .optional()
    .isLength({ min: 7 })
    .withMessage("Contact number is too short"),

  body("license_number")
    .optional()
    .isLength({ min: 3 })
    .withMessage("License number is invalid"),

  body("gender")
    .optional()
    .isIn(["Male", "Female", "Other", "male", "female", "other"])
    .withMessage("Invalid gender"),
];

const updateDriverValidator = [
  body("first_name")
    .optional()
    .notEmpty()
    .withMessage("First name cannot be empty"),

  body("last_name")
    .optional()
    .notEmpty()
    .withMessage("Last name cannot be empty"),

  body("contact_number")
    .optional()
    .isLength({ min: 7 })
    .withMessage("Contact number is too short"),

  body("license_number")
    .optional()
    .isLength({ min: 3 })
    .withMessage("License number is invalid"),

  body("gender")
    .optional()
    .isIn(["Male", "Female", "Other", "male", "female", "other"])
    .withMessage("Invalid gender"),
];

module.exports = {
  createDriverValidator,
  updateDriverValidator,
};