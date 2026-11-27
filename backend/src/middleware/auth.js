import jwt from "jsonwebtoken";
import { HttpError } from "../lib/http.js";

function readToken(req) {
  const header = req.headers.authorization ?? "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}

function decode(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, "Session expired. Log in again.");
  }
}

export function requireAuth(req, _res, next) {
  const token = readToken(req);
  if (!token) throw new HttpError(401, "Log in to continue.");
  const { sub, role } = decode(token);
  req.user = { id: sub, role };
  next();
}

// For public routes that personalise the response when a user is logged in.
export function optionalAuth(req, _res, next) {
  const token = readToken(req);
  if (token) {
    const { sub, role } = decode(token);
    req.user = { id: sub, role };
  }
  next();
}

export const requireAdmin = [
  requireAuth,
  (req, _res, next) => {
    if (req.user.role !== "ADMIN") throw new HttpError(403, "Admin access required.");
    next();
  },
];
