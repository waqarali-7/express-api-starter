# Express + TypeScript REST API Starter

A production-shaped REST API foundation — the boilerplate every Node backend needs, done properly. **Layered architecture, JWT auth, Zod validation, centralized error handling, and a full integration test suite.**

Not a toy: this is the structure I reach for when starting a real Node API.

---

## What's in it

- **JWT authentication** — register, login, bcrypt-hashed passwords, bearer-token-protected routes.
- **Zod validation** — request bodies validated by schema before controllers run; clean 400s with field-level messages.
- **Layered architecture** — routes → controllers → services → repository, each with one job. Business logic is independent of Express and fully testable.
- **Centralized error handling** — typed error classes (`BadRequestError`, `ConflictError`, …) become consistent JSON responses; controllers just throw.
- **Swappable persistence** — storage sits behind a `UserRepository` interface; the in-memory demo store swaps for Prisma/Knex/TypeORM without touching business logic.
- **Integration tests** — 10 tests exercising the real HTTP stack end-to-end, using Node's built-in test runner (no framework needed).

---

## Architecture

```
HTTP request
   │
   ▼
routes ──► middleware (validate, auth) ──► controllers ──► services ──► repository
   ▲                                                          │
   └──────────────── central error handler ◄─────────────────┘
```

Each layer has a single responsibility:

| Layer | Job |
|---|---|
| **routes** | Map URLs to middleware + controllers |
| **middleware** | Validation, auth, async error capture |
| **controllers** | Thin HTTP ↔ service translation |
| **services** | Business logic, framework-independent |
| **repository** | Persistence behind an interface |

The win: you can unit-test `AuthService` with no HTTP, swap the database with no logic changes, and add a route without touching error handling. That separation is what makes a codebase survive growth.

---

## API

| Method | Route | Auth | Body |
|---|---|---|---|
| `GET` | `/api/health` | — | — |
| `POST` | `/api/auth/register` | — | `{ email, name, password }` |
| `POST` | `/api/auth/login` | — | `{ email, password }` |
| `GET` | `/api/me` | Bearer | — |
| `GET` | `/api/users` | Bearer | — |

```bash
# Register
curl -X POST localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"ada@example.com","name":"Ada","password":"supersecret123"}'

# Use the returned token
curl localhost:4000/api/me -H "Authorization: Bearer <token>"
```

---

## Run it

```bash
git clone https://github.com/waqarali-7/express-api-starter.git
cd express-api-starter
npm install
npm run dev        # http://localhost:4000
```

### Tests

```bash
npm test
```

Runs 10 integration tests against a live in-process server — full register/login/auth flow plus error cases.

---

## Going to production

- **Database** — implement `UserRepository` against your ORM. Services and controllers don't change.
- **Secrets** — set `JWT_SECRET` and friends via environment (see `src/lib/config.ts`).
- **More resources** — add a service + controller + routes following the same pattern.

---

## Production considerations

This repo is intentionally a clean *foundation*, not a deployed system — the in-memory store and dev defaults keep it runnable in one `npm install`. Here's what I'd add to take it to production, and why. (These are the decisions that actually matter once real traffic and a second engineer show up.)

**Persistence & data access.** Swap `InMemoryUserRepository` for a real database behind the same `UserRepository` interface — Postgres with Prisma or Drizzle. The interface seam means services don't change. At that point the things that matter are: a unique index on `email` (enforce uniqueness in the DB, not just the app, to close the register race where two requests pass the "already exists?" check simultaneously), connection pooling sized to the DB's limits, and migrations checked into version control.

**Auth hardening.** The current JWT flow is deliberately minimal. Production needs: refresh tokens with rotation (short-lived access tokens, long-lived refresh tokens stored httpOnly), a token revocation/denylist so logout actually invalidates server-side, and `bcryptRounds` tuned to ~250ms on the target hardware (cost should rise with CPU speed). I'd also move the secret to a real secrets manager, not an env var in plaintext.

**Abuse & resilience.** Rate limiting on `/auth/*` (login and register are the brute-force and enumeration targets) — a sliding window in Redis keyed by IP + email. Request body size limits. A circuit breaker or timeout on the DB calls so a slow database degrades gracefully instead of exhausting the connection pool.

**Observability.** Structured JSON logging with a request ID propagated through each request (so you can trace one user's path through the logs), not `console.error`. Metrics (request rate, error rate, p95 latency per route) and health/readiness endpoints that actually check the DB connection, so the orchestrator pulls a bad instance out of rotation.

**Testing depth.** The current suite covers the happy path plus the main error cases. Before I'd call it production-ready I'd add: the register-race concurrency test, token-expiry and tampered-token cases, and a load test to find where latency degrades. Plus CI running the suite on every PR.

**Scaling shape.** This is stateless except for the in-memory store, so horizontal scaling is mostly free once state moves to Postgres/Redis — run N instances behind a load balancer. The first bottleneck under load is usually the DB, addressed with read replicas for the read-heavy `GET` routes and caching hot lookups (a user's own profile) in Redis with explicit invalidation on update. I'd reach for those only when metrics justify them, not preemptively.

The theme: the code here is the skeleton. Production-readiness is mostly in the operational layer around it — and knowing *which* of these to do first (DB uniqueness and rate limiting early; read replicas only when measured) is the part that comes from having run these systems.

---

## License

MIT.

---

Built by **Waqar Ali** — senior full-stack & AI automation engineer.
[Upwork](https://www.upwork.com/freelancers/waqarali7) · [GitHub](https://github.com/waqarali-7)