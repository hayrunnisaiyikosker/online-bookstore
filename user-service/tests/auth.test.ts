import os from "node:os";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../src/app";
import { User } from "../src/models/user";

const jwtSecret = "test-secret-that-is-long-enough-1234";
const app = createApp({ isDatabaseConnected: () => true, jwtSecret });
const account = {
  fullName: "Test User",
  email: "test@example.com",
  password: "password123",
};

const register = (body: object) => request(app).post("/auth/register").send(body);
const login = (body: object) => request(app).post("/auth/login").send(body);

beforeAll(async () => {
  // A separate database, so tests never touch your real users.
  await mongoose.connect(
    process.env.TEST_MONGO_URL ?? "mongodb://127.0.0.1:27018/booknest_users_test",
    {
      serverSelectionTimeoutMS: 3000,
      // Jest blocks the import the MongoDB driver uses to load "os" itself.
      runtimeAdapters: { os },
    },
  );
  await User.init();
});

beforeEach(async () => {
  await User.deleteMany({});
});

afterAll(() => mongoose.disconnect());

describe("register", () => {
  test("creates a customer and never returns the password", async () => {
    const res = await register(account);
    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({
      id: expect.any(String),
      fullName: "Test User",
      email: "test@example.com",
      role: "CUSTOMER",
    });
  });

  test("stores a hash instead of the password", async () => {
    await register(account);
    const user = await User.findOne({ email: account.email });
    expect(user?.passwordHash).toMatch(/^\$2/);
    expect(user?.passwordHash).not.toContain(account.password);
  });

  test("ignores a role sent by the client", async () => {
    const res = await register({ ...account, role: "ADMIN" });
    expect(res.body.user.role).toBe("CUSTOMER");
  });

  test("rejects an email that is already used, whatever its case", async () => {
    await register(account);
    const res = await register({ ...account, email: "TEST@example.com" });
    expect(res.status).toBe(409);
  });

  test.each([
    ["missing name", { fullName: undefined }, "fullName"],
    ["invalid email", { email: "not-an-email" }, "email"],
    ["short password", { password: "short" }, "password"],
    ["password over 72 bytes", { password: "a".repeat(73) }, "password"],
  ])("rejects %s", async (_name, change, field) => {
    const res = await register({ ...account, ...change });
    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe(field);
  });

  test("rejects broken JSON", async () => {
    const res = await request(app)
      .post("/auth/register")
      .set("Content-Type", "application/json")
      .send("{broken");
    expect(res.status).toBe(400);
  });
});

describe("login", () => {
  beforeEach(async () => {
    await register(account);
  });

  test("returns a token with the user ID and role that lasts 1 hour", async () => {
    const res = await login({ email: account.email, password: account.password });
    expect(res.status).toBe(200);
    const token = jwt.verify(res.body.token, jwtSecret) as jwt.JwtPayload;
    expect(token.sub).toBe(res.body.user.id);
    expect(token.role).toBe("CUSTOMER");
    expect(token.exp! - token.iat!).toBe(3600);
  });

  test("gives the same answer for a wrong password and an unknown email", async () => {
    const wrong = await login({ email: account.email, password: "wrong-password" });
    const unknown = await login({ email: "nobody@example.com", password: "password123" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  test("rejects a query object in place of an email", async () => {
    const res = await login({ email: { $ne: null }, password: "password123" });
    expect(res.status).toBe(400);
  });
});
