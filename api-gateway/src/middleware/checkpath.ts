import type { RequestHandler } from "express";

// Refuses addresses that the gateway and a service could read differently,
// such as /api/books/../orders, because they could get around the rules.
export const checkPath: RequestHandler = (req, res, next) => {
  let path: string;
  try {
    path = decodeURIComponent(req.path);
  } catch {
    path = "//";
  }
  if (/\/\/|\\|\/\.{1,2}(\/|$)|%|;/.test(path) || /%2f/i.test(req.path)) {
    res.status(400).json({ error: "Invalid address" });
    return;
  }
  next();
};