import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    if (statusCode === 404) {
      this.name = "NotFound";
    } else if (statusCode === 422) {
      this.name = "UnprocessableEntity";
    } else if (statusCode >= 400 && statusCode < 500) {
      this.name = "RequestError";
    } else {
      this.name = "InternalServerError";
    }
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: "NotFound",
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "ValidationError",
      message: "Request validation failed",
      details: err.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      error: "InvalidJSON",
      message: "Malformed JSON request body",
    });
  }

  const statusCode = Number(err.statusCode) || 500;
  return res.status(statusCode).json({
    error: err.name || (statusCode >= 500 ? "InternalServerError" : "RequestError"),
    message: err.message || "An unexpected error occurred",
    ...(err.details ? { details: err.details } : {}),
  });
}
