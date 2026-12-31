import type { RequestHandler } from "express";
import { readToken } from "../utils/jwt";

// Is this person logged in? If so, tell the service behind the gateway who it is.
export function authenticate(jwtSecret: string): RequestHandler {
  return (req, res, next) => {
    const [scheme, token] = (req.headers.authorization ?? "").split(" ");
    const user = scheme === "Bearer" && token ? readToken(token, jwtSecret) : null;
    if (!user) {
      res.status(401).json({ error: "Not logged in" });
      return;
    }
    res.locals.user = user;
    req.headers["x-user-id"] = user.id;
    req.headers["x-user-role"] = user.role;
    next();
  };
}