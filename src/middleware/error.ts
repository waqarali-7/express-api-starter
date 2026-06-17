import { Request, Response, NextFunction } from "express";
import { AppError } from "../lib/errors.js";

/** 404 for any unmatched route. */
export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found." } });
}

/**
 * Central error handler. Every thrown AppError becomes a clean JSON response
 * with the right status. Unknown errors become a 500 without leaking internals.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
) {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: { code: err.code, message: err.message },
    });
    return;
  }

  console.error("[unhandled]", err);
  res.status(500).json({
    error: { code: "INTERNAL", message: "Something went wrong." },
  });
}
