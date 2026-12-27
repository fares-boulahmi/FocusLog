import jwt from "jsonwebtoken";
import HttpError from "../utils/HttpError.js";
import { asUser } from "../utils/owned.js";

export function requireAuth(req, res, next) {
  try {
    const [scheme, token] = (req.headers.authorization ?? "").split(" ");
    if (scheme !== "Bearer") throw new Error("No token");
    const { sub, role } = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    req.user = { id: sub, role };
  } catch {
    throw new HttpError(401, "Please log in");
  }
  asUser(req.user.id, next);
}

export function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") throw new HttpError(403, "Not allowed");
  next();
}
