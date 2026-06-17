import { Response } from "express";
import { AuthService } from "../services/auth.service.js";
import { AuthedRequest } from "../middleware/auth.js";
import { UserRepository, toPublicUser } from "../models/user.repository.js";
import { NotFoundError } from "../lib/errors.js";

/**
 * Controllers are thin: they translate HTTP ↔ service calls. No business logic,
 * no validation (middleware did that), no error formatting (central handler
 * does that). Just orchestration.
 */
export function makeAuthController(auth: AuthService) {
  return {
    async register(req: AuthedRequest, res: Response) {
      const result = await auth.register(req.body);
      res.status(201).json(result);
    },

    async login(req: AuthedRequest, res: Response) {
      const result = await auth.login(req.body);
      res.status(200).json(result);
    },
  };
}

export function makeUserController(users: UserRepository) {
  return {
    /** The authenticated user's own profile. */
    async me(req: AuthedRequest, res: Response) {
      const user = await users.findById(req.user!.sub);
      if (!user) throw new NotFoundError("User not found.");
      res.json({ user: toPublicUser(user) });
    },

    /** List all users (protected) — demonstrates a protected collection route. */
    async list(_req: AuthedRequest, res: Response) {
      const all = await users.list();
      res.json({ users: all.map(toPublicUser), count: all.length });
    },
  };
}
