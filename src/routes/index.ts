import { Router } from "express";
import { AuthService } from "../services/auth.service.js";
import { UserRepository } from "../models/user.repository.js";
import { makeAuthController, makeUserController } from "../controllers/index.js";
import { asyncHandler, requireAuth } from "../middleware/auth.js";
import {
  validateBody,
  registerSchema,
  loginSchema,
} from "../middleware/validate.js";

export function buildRouter(auth: AuthService, users: UserRepository): Router {
  const router = Router();
  const authCtrl = makeAuthController(auth);
  const userCtrl = makeUserController(users);

  router.get("/health", (_req, res) => res.json({ status: "ok" }));

  // Public auth routes
  router.post(
    "/auth/register",
    validateBody(registerSchema),
    asyncHandler(authCtrl.register)
  );
  router.post(
    "/auth/login",
    validateBody(loginSchema),
    asyncHandler(authCtrl.login)
  );

  // Protected routes
  router.get("/me", requireAuth(auth), asyncHandler(userCtrl.me));
  router.get("/users", requireAuth(auth), asyncHandler(userCtrl.list));

  return router;
}
