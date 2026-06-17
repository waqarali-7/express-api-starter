import { Request, Response, NextFunction } from "express";
import { ZodSchema, z } from "zod";
import { BadRequestError } from "../lib/errors.js";

/**
 * Validation middleware. Parses and validates the request body against a Zod
 * schema before the controller runs, so controllers can trust their input and
 * never hand-roll validation.
 */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const first = result.error.issues[0];
      const path = first.path.join(".");
      throw new BadRequestError(
        `${path ? path + ": " : ""}${first.message}`
      );
    }
    req.body = result.data;
    next();
  };
}

export const registerSchema = z.object({
  email: z.string().email("must be a valid email"),
  name: z.string().min(1, "is required").max(80),
  password: z.string().min(8, "must be at least 8 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("must be a valid email"),
  password: z.string().min(1, "is required"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
