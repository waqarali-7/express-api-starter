import { randomUUID } from "crypto";

/**
 * User persistence behind an interface.
 *
 * The demo ships an in-memory implementation so it runs with zero setup. To
 * use a real database, implement `UserRepository` against Prisma / Knex /
 * TypeORM — nothing else in the app changes, because services depend on the
 * interface, not the implementation.
 */

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
}

/** What we send back to clients — never the password hash. */
export type PublicUser = Omit<User, "passwordHash">;

export function toPublicUser(u: User): PublicUser {
  const { passwordHash, ...pub } = u;
  return pub;
}

export interface UserRepository {
  create(data: Omit<User, "id" | "createdAt">): Promise<User>;
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  list(): Promise<User[]>;
}

export class InMemoryUserRepository implements UserRepository {
  private users = new Map<string, User>();

  async create(data: Omit<User, "id" | "createdAt">): Promise<User> {
    const user: User = {
      ...data,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.users.set(user.id, user);
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === email.toLowerCase()) return u;
    }
    return null;
  }

  async findById(id: string): Promise<User | null> {
    return this.users.get(id) ?? null;
  }

  async list(): Promise<User[]> {
    return [...this.users.values()];
  }
}

// Single shared instance for the demo.
export const userRepository: UserRepository = new InMemoryUserRepository();
