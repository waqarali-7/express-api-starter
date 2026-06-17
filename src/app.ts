import express, { Express } from "express";
import cors from "cors";
import { AuthService } from "./services/auth.service.js";
import { userRepository } from "./models/user.repository.js";
import { buildRouter } from "./routes/index.js";
import { errorHandler, notFound } from "./middleware/error.js";

/**
 * Build the Express app. Exported as a factory (not started here) so tests can
 * import a fresh app without binding to a port.
 */
export function createApp(): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const auth = new AuthService(userRepository);
  app.use("/api", buildRouter(auth, userRepository));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
