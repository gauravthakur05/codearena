export function notFound(_req, res) {
  res.status(404).json({ error: "Route not found." });
}

export function errorHandler(err, _req, res, _next) {
  if (err.code === "P2002") {
    return res.status(409).json({ error: "That value is already taken." });
  }
  const status = err.status ?? 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    error: status === 500 ? "Something went wrong on our side." : err.message,
    ...(err.details && { details: err.details }),
  });
}
