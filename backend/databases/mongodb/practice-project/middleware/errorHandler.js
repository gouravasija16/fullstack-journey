import { ApiError } from "../utils/ApiError.js";

// Runs when no route matched
export function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// The one place where errors become responses. 4 parameters = error handler.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);          // the response already started, so let Express close it

  let status = 500;
  let message = "Something went wrong";           // generic: never leak internal details
  let details;

  if (err.name === "ValidationError" && err.errors) {            // a Mongoose rule failed
    status = 400;
    message = "Validation failed";
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === "CastError") {                         // e.g. a bad ObjectId
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {                               // duplicate key (unique index)
    status = 409;
    const field = Object.keys(err.keyValue || {})[0];
    message = field ? `${field} already exists` : "Duplicate value";
  } else if (err.type === "entity.parse.failed") {               // broken JSON body
    status = 400;
    message = "Request body is not valid JSON";
  } else if (err.type === "entity.too.large") {
    status = 413;
    message = "Request body is too large";
  } else if (err.status >= 400 && err.status < 500) {            // our ApiError, or the 400s from gameQueries
    status = err.status;
    message = err.message;
    details = err.details;
  }

  if (status >= 500) console.error(err);                         // the real error goes to MY log, not to the user

  res.status(status).json({ error: message, ...(details && { details }) });
}