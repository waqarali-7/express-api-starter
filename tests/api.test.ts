import { test, before } from "node:test";
import assert from "node:assert/strict";
import type { Express } from "express";
import { createApp } from "../src/app.ts";

/**
 * Integration tests against the real app (no mocks), exercising the full
 * middleware → controller → service → repository stack over HTTP.
 */

let app: Express;
let baseUrl: string;
let server: ReturnType<Express["listen"]>;

before(async () => {
  app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      baseUrl = `http://localhost:${port}`;
      resolve();
    });
  });
});

const json = (path: string, opts: RequestInit = {}) =>
  fetch(`${baseUrl}${path}`, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts.headers ?? {}) },
  });

const creds = {
  email: "ada@example.com",
  name: "Ada Lovelace",
  password: "supersecret123",
};

test("health check returns ok", async () => {
  const res = await json("/api/health");
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: "ok" });
});

test("register creates a user and returns a token", async () => {
  const res = await json("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(creds),
  });
  assert.equal(res.status, 201);
  const body = await res.json();
  assert.ok(body.token, "token present");
  assert.equal(body.user.email, creds.email);
  assert.equal(body.user.passwordHash, undefined, "never leak hash");
});

test("register rejects a duplicate email with 409", async () => {
  const res = await json("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(creds),
  });
  assert.equal(res.status, 409);
  const body = await res.json();
  assert.equal(body.error.code, "CONFLICT");
});

test("register rejects a weak password with 400", async () => {
  const res = await json("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ ...creds, email: "x@example.com", password: "short" }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.error.code, "BAD_REQUEST");
  assert.match(body.error.message, /password/);
});

test("login with correct credentials returns a token", async () => {
  const res = await json("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: creds.email, password: creds.password }),
  });
  assert.equal(res.status, 200);
  assert.ok((await res.json()).token);
});

test("login with wrong password returns 401", async () => {
  const res = await json("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: creds.email, password: "wrongpass" }),
  });
  assert.equal(res.status, 401);
});

test("protected route rejects missing token with 401", async () => {
  const res = await json("/api/me");
  assert.equal(res.status, 401);
});

test("protected route works with a valid token", async () => {
  const login = await json("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: creds.email, password: creds.password }),
  });
  const { token } = await login.json();

  const res = await json("/api/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).user.email, creds.email);
});

test("protected route rejects a garbage token with 401", async () => {
  const res = await json("/api/me", {
    headers: { Authorization: "Bearer not-a-real-token" },
  });
  assert.equal(res.status, 401);
});

test("unknown route returns 404", async () => {
  const res = await json("/api/does-not-exist");
  assert.equal(res.status, 404);
  server.close();
});
