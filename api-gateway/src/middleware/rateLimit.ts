import { rateLimit } from "express-rate-limit";

const ONE_MINUTE = 60_000;

function limitPerMinute(limit: number) {
  return rateLimit({
    windowMs: ONE_MINUTE,
    limit,
    standardHeaders: "draft-8", // tells the client how many requests are left
    legacyHeaders: false,
    message: { error: "Too many requests, please wait a minute" },
  });
}

// For every request: enough for normal use, too few to flood the services.
export const generalLimit = () => limitPerMinute(300);

// For login and register: makes guessing passwords very slow.
export const authLimit = () => limitPerMinute(10);