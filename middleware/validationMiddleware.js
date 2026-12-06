const validateRequest = (schemas = {}) => {
  return (req, res, next) => {
    const sources = ["body", "params", "query"];

    for (const source of sources) {
      const schema = schemas[source];
      if (!schema) continue;

      const { error, value } = schema.validate(req[source], {
        abortEarly: false,
        stripUnknown: true,
      });

      if (error) {
        error.statusCode = 400;
        error.isJoi = true;
        return next(error);
      }

      req[source] = value;
    }

    next();
  };
};

export default validateRequest;