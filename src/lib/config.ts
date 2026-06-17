/**
 * Centralized config. Reads from the environment with safe defaults so the
 * app runs out of the box for the demo, while still being override-ready for
 * production.
 */
export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1h",
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS ?? 10),
};
