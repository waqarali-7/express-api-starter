import { Request, Response, NextFunction, RequestHandler } from "express";
import { UnauthorizedError } from "../lib/errors.js";
import { AuthService, TokenPayload } from "../services/auth.service.js";

/** Attach the decoded token to the request for downstream handlers. */
export interface AuthedRequest extends Request {
  user?: TokenPayload;
}

/**
 * Wraps an async route handler so thrown errors (including rejected promises)
 * reach the central error middleware instead of crashing the process. Without
 * this, an `await` that rejects in a handler is an unhandled rejection.
 */
export function asyncHandler(fn: RequestHandler): RequestHandler {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

/** Require a valid Bearer token; populates req.user. */
export function requireAuth(auth: AuthService) {
  return (req: AuthedRequest, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new UnauthorizedError("Missing Bearer token.");
    }
    const token = header.slice("Bearer ".length);
    req.user = auth.verifyToken(token);
    next();
  };
}
