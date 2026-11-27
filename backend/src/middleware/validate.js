// Parses req[source] with a zod schema and replaces it with the parsed result.
export const validate = (schema, source = "body") => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    return next(Object.assign(new Error("Invalid input"), {
      status: 400,
      details: result.error.flatten().fieldErrors,
    }));
  }
  req[source] = result.data;
  next();
};
