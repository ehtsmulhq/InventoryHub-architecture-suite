const { validationResult } = require("express-validator");

/**
 * Middleware to check validation results from express-validator.
 * Returns 400 with detailed errors if validation fails.
 */
module.exports = function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: "Validation failed",
      errors: errors.array().map((e) => ({
        field: e.path,
        message: e.msg,
      })),
    });
  }
  next();
};
