const { validationResult, param } = require('express-validator');

// Runs after express-validator chains; replies 400 with the first message per field.
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: e.msg }));
  return res.status(400).json({ message: errors[0].message, errors });
};

const idParam = (name = 'id') => param(name).isMongoId().withMessage('Invalid id');

module.exports = { validate, idParam };
