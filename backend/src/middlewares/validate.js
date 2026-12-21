export function validate(schema, target = 'body') {
  return (req, _res, next) => {
    try {
      const parsed = schema.parse(req[target]);
      if (target === 'query') {
        req.validatedQuery = parsed;
      } else if (target === 'params') {
        req.validatedParams = parsed;
      } else {
        req.body = parsed;
      }
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
