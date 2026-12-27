import HttpError from "../utils/HttpError.js";

export function notFound(req) {
  throw new HttpError(404, `No route ${req.method} ${req.path}`);
}

export function errorHandler(err, req, res, next) {
  let status = err.status ?? 500;
  let message = err.message;
  if (err.name === "ValidationError" || err.name === "CastError") status = 400;
  if (err.code === 11000)
    [status, message] = [409, "Already running or open. Reload."];
  if (status >= 500) {
    console.error(err);
    message = "Server error";
  }
  res.status(status).json({ message, ...err.extra });
}
