import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error instanceof ZodError) {
    res.status(400).json({
      error: "Invalid data",
      details: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }
  // Errors from express.json(), such as broken JSON or a body that is too big.
  if (error.expose && error.status >= 400 && error.status < 500) {
    res.status(error.status).json({ error: "Invalid request body" });
    return;
  }
  req.log.error(error);
  res.status(500).json({ error: "Internal server error" });
};