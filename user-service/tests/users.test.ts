import os from "node:os";
import mongoose from "mongoose";
import request from "supertest";
import { createAdmin } from "../src/admin";
import { createApp } from "../src/app";
import { User } from "../src/models/user";

const app = createApp({
  isDatabaseConnected: () => true,
  jwtSecret: "test-secret-that-is-long-enough-1234",
});
const address = { line: "1 Book Street", city: "Izmir", postalCode: "35000", country: "Turkey" };
let userId: string;

const getMe = (id = userId) => request(app).get("/users/me").set("x-user-id", id);
const putMe = (body: object) =>
  request(app).put("/users/me").set("x-user-id", userId).send(body);

beforeAll(async () => {
  await mongoose.connect(process.env.TEST_MONGO_URL ?? "mongodb://127.0.0.1:27018", {
    // Its own database, because Jest runs the test files at the same time.
    dbName: "booknest_users_test_profiles",
    serverSelectionTimeoutMS: 3000,
    // Jest blocks the import the MongoDB driver uses to load "os" itself.
    runtimeAdapters: { os },
  });
  await User.init();
});

beforeEach(async () => {
  await User.deleteMany({});
  const res = await request(app)
    .post("/auth/register")
    .send({ fullName: "Test User", email: "test@example.com", password: "password123" });
  userId = res.body.user.id;
});

afterAll(() => mongoose.disconnect());

describe("profile", () => {
  test("returns the profile without the password hash", async () => {
    const res = await getMe();
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: userId,
      fullName: "Test User",
      email: "test@example.com",
      role: "CUSTOMER",
      phone: null,
      addresses: [],
      preferences: {},
      createdAt: expect.any(String),
    });
  });

  test("saves the name, phone, addresses and preferences", async () => {
    const changes = {
      fullName: "New Name",
      phone: "+90 555 123 4567",
      addresses: [address],
      preferences: { favouriteGenre: "Fantasy", newsletter: true },
    };
    expect((await putMe(changes)).status).toBe(200);
    const { user } = (await getMe()).body;
    expect(user).toMatchObject(changes);
  });

  test("keeps the fields that are not sent", async () => {
    await putMe({ phone: "+90 555 123 4567" });
    await putMe({ fullName: "New Name" });
    const { user } = (await getMe()).body;
    expect(user).toMatchObject({ fullName: "New Name", phone: "+90 555 123 4567" });
  });

  test("ignores changes to the email and role", async () => {
    const res = await putMe({ email: "other@example.com", role: "ADMIN" });
    expect(res.body.user).toMatchObject({ email: "test@example.com", role: "CUSTOMER" });
  });

  test.each([
    ["empty name", { fullName: " " }],
    ["invalid phone", { phone: "abc" }],
    ["address without a city", { addresses: [{ ...address, city: undefined }] }],
    ["preference name with a $", { preferences: { $set: "x" } }],
  ])("rejects %s", async (_name, changes) => {
    expect((await putMe(changes)).status).toBe(400);
  });

  test("returns 401 without a valid user ID and 404 for a deleted user", async () => {
    expect((await request(app).get("/users/me")).status).toBe(401);
    expect((await getMe("not-an-id")).status).toBe(401);
    await User.deleteMany({});
    expect((await getMe()).status).toBe(404);
  });
});

describe("administrator", () => {
  const login = () =>
    request(app)
      .post("/auth/login")
      .send({ email: "admin@example.com", password: "admin-password" });

  test("is created once and can log in", async () => {
    expect(await createAdmin("admin@example.com", "admin-password")).toBe("created");
    expect(await createAdmin("admin@example.com", "admin-password")).toBe("already exists");
    expect((await login()).body.user.role).toBe("ADMIN");
  });

  test("does not turn an existing customer into an administrator", async () => {
    await expect(createAdmin("test@example.com", "admin-password")).rejects.toThrow("customer");
    expect((await getMe()).body.user.role).toBe("CUSTOMER");
  });
});
