import type { RequestHandler } from "express";

const USER_HEADERS = ["x-user-id", "x-user-role"];

// Services trust these headers, so a client must never be able to set them.
// Only authenticate may add them. Some servers read x_user_id as x-user-id,
// so both spellings are removed.
export const removeUserHeaders: RequestHandler = (req, _res, next) => {
  for (const name of Object.keys(req.headers)) {
    if (USER_HEADERS.includes(name.replaceAll("_", "-"))) delete req.headers[name];
  }
  next();
};