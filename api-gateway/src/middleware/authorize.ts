import type { RequestHandler } from "express";
import type { Role } from "../utils/jwt";

// Is this person allowed to do this? Use it after authenticate.
export function authorize(role: Role): RequestHandler {
  return (_req, res, next) => {
    if (res.locals.user?.role !== role) {
      res.status(403).json({ error: "Not allowed" });
      return;
    }
    next();
  };
}