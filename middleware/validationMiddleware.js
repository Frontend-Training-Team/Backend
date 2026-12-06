import { CreateAppError } from "./errorHandler.js";

// Validates a single request part against a Joi schema and forwards 400 errors.
const validatePart = (schema, data, next) => {
  if (!schema) return { valid: true };

  // Collect all errors, reject unknown keys, and coerce types.
  const { error, value } = schema.validate(data, {
    abortEarly: false,
    allowUnknown: false,
    convert: true,
  });

  if (error) {
    const message = error.details
      .map((detail) => detail.message.replace(/"/g, ""))
      .join(", ");
    next(new CreateAppError(message, 400));
    return { valid: false };
  }

  return { valid: true, value };
};

// Express middleware factory that validates and sanitizes params, query, and body.
export const validateRequest = ({ body, params, query } = {}) => {
  return (req, res, next) => {
    if (params) {
      const resParams = validatePart(params, req.params, next);
      if (!resParams.valid) return;
      req.params = resParams.value;
    }

    if (query) {
      const resQuery = validatePart(query, req.query, next);
      if (!resQuery.valid) return;
      // Mutate req.query in place to preserve Express's getter/setter.
      Object.assign(req.query, resQuery.value);
    }

    if (body) {
      const resBody = validatePart(body, req.body, next);
      if (!resBody.valid) return;
      req.body = resBody.value;
    }

    return next();
  };
};