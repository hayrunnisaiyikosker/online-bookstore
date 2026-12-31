import type { Request, RequestHandler } from "express";

const KB = 1024;
const JSON_RULE = { types: ["application/json"], maxBytes: 100 * KB, error: "Please send JSON" };
const COVER_RULE = {
  types: ["image/jpeg", "image/png", "image/webp"],
  maxBytes: 2 * KB * KB,
  error: "Please send a JPEG, PNG or WebP image",
};

// Book covers are the only images; everything else is JSON.
function ruleFor(req: Request) {
  const isCover = req.method === "POST" && req.originalUrl.split("?")[0] === "/api/books/covers";
  return isCover ? COVER_RULE : JSON_RULE;
}

// Checks the type and size of the data without reading it, so that it can
// still be forwarded. Each service checks its own fields.
export const checkBody: RequestHandler = (req, res, next) => {
  if (req.headers["transfer-encoding"]) {
    res.status(411).json({ error: "The request must say how big it is" });
    return;
  }

  const rule = ruleFor(req);
  const size = Number(req.headers["content-length"] ?? 0);
  if (size > rule.maxBytes) {
    res.status(413).json({ error: "The request is too big" });
    return;
  }
  if (size > 0 && !req.is(rule.types)) {
    res.status(415).json({ error: rule.error });
    return;
  }
  next();
};