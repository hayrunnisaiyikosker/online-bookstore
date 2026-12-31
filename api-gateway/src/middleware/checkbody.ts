import type { RequestHandler } from "express";

const MAX_BODY_BYTES = 100 * 1024;

// Checks the type and size of the data without reading it, so that it can
// still be forwarded. Each service checks its own fields.
export const checkBody: RequestHandler = (req, res, next) => {
  if (req.headers["transfer-encoding"]) {
    res.status(411).json({ error: "The request must say how big it is" });
    return;
  }

  const size = Number(req.headers["content-length"] ?? 0);
  if (size > MAX_BODY_BYTES) {
    res.status(413).json({ error: "The request is too big" });
    return;
  }
  if (size > 0 && !req.is("application/json")) {
    res.status(415).json({ error: "Please send JSON" });
    return;
  }
  next();
};