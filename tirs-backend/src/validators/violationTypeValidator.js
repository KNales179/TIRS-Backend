const { body } = require("express-validator");

const allowedStatuses = ["ACTIVE", "INACTIVE"];

const createViolationTypeValidator = [
  body("violation_code")
    .trim()
    .notEmpty()
    .withMessage("Violation code is required")
    .isLength({ max: 50 })
    .withMessage("Violation code must not exceed 50 characters"),

  body("name")
    .trim()
    .notEmpty()
    .withMessage("Violation name is required")
    .isLength({ max: 255 })
    .withMessage("Violation name must not exceed 255 characters"),

  body("group_name")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 255 })
    .withMessage("Group name must not exceed 255 characters"),

  body("offense_level")
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1 })
    .withMessage("Offense level must be at least 1"),

  body("penalty_amount")
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage("Penalty amount must be 0 or higher"),

  body("status")
    .optional({ nullable: true, checkFalsy: true })
    .isIn(allowedStatuses)
    .withMessage("Invalid violation type status"),
];

const updateViolationTypeValidator = createViolationTypeValidator;

module.exports = {
  createViolationTypeValidator,
  updateViolationTypeValidator,
};