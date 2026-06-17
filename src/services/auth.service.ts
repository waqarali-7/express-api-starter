import bcrypt from "bcryptjs";
import jwt, { SignOptions } from "jsonwebtoken";
import { config } from "../lib/config.js";
import { ConflictError, UnauthorizedError } from "../lib/errors.js";
import {
  PublicUser,
  User,
  UserRepository,
  toPublicUser,
} from "../models/user.repository.js";

/**
 * Auth business logic, independent of Express. Controllers call into this;
 * this calls into the repository. That separation means the logic is testable
 * without HTTP and the storage is swappable without touching the logic.
 */

export interface TokenPayload {
  sub: string;
  email: string;
}

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async register(input: {
    email: string;
    name: string;
    password: string;
  }): Promise<{ user: PublicUser; token: string }> {
    const existing = await this.users.findByEmail(input.email);
    if (existing) {
      throw new ConflictError("An account with this email already exists.");
    }

    const passwordHash = await bcrypt.hash(input.password, config.bcryptRounds);
    const user = await this.users.create({
      email: input.email,
      name: input.name,
      passwordHash,
    });

    return { user: toPublicUser(user), token: this.issueToken(user) };
  }

  async login(input: {
    email: string;
    password: string;
  }): Promise<{ user: PublicUser; token: string }> {
    const user = await this.users.findByEmail(input.email);
    // Same error whether email or password is wrong — don't leak which.
    if (!user) throw new UnauthorizedError("Invalid email or password.");

    const ok = await bcrypt.compare(input.password, user.passwordHash);
    if (!ok) throw new UnauthorizedError("Invalid email or password.");

    return { user: toPublicUser(user), token: this.issueToken(user) };
  }

  issueToken(user: User): string {
    const payload: TokenPayload = { sub: user.id, email: user.email };
    const options: SignOptions = {
      expiresIn: config.jwtExpiresIn as SignOptions["expiresIn"],
    };
    return jwt.sign(payload, config.jwtSecret, options);
  }

  verifyToken(token: string): TokenPayload {
    try {
      return jwt.verify(token, config.jwtSecret) as TokenPayload;
    } catch {
      throw new UnauthorizedError("Invalid or expired token.");
    }
  }
}
