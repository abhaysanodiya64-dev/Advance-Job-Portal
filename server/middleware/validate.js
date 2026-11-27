const AppError = require('../utils/AppError');

const validate = (schema, property = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[property], {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const errors = error.details.map((d) => d.message.replace(/"/g, ''));
    return next(new AppError(errors.join(', '), 400, errors));
  }

  req[property] = value;
  next();
};

module.exports = validate;
