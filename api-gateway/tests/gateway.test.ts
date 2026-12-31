import http from "node:http";
import type { AddressInfo } from "node:net";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "../src/app";

const frontendUrl = "http://localhost:5173";
const jwtSecret = "test-secret-that-is-long-enough-1234";
const servers: http.Server[] = [];
let app: ReturnType<typeof createApp>;

// A small fake service that reports back what it received.
async function fakeService(name: string) {
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          service: name,
          method: req.method,
          url: req.url,
          userId: req.headers["x-user-id"] ?? req.headers["x_user_id"] ?? null,
          role: req.headers["x-user-role"] ?? null,
          body,
        }),
      );
    });
  });
  servers.push(server);
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

beforeAll(async () => {
  app = createApp({
    userServiceUrl: await fakeService("users"),
    catalogServiceUrl: await fakeService("catalog"),
    orderServiceUrl: await fakeService("orders"),
    frontendUrl,
    jwtSecret,
  });
});

afterAll(async () => {
  for (const server of servers) {
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
  }
});

const tokenFor = (role: string, secret = jwtSecret, options: jwt.SignOptions = {}) =>
  jwt.sign({ role }, secret, { subject: "user-1", expiresIn: "1h", ...options });

type Method = "get" | "post" | "put" | "patch" | "delete";
const send = (method: Method, path: string, token?: string) => {
  const req = request(app)[method](path);
  return token ? req.set("Authorization", `Bearer ${token}`) : req;
};

test("GET /health returns 200", async () => {
  const res = await send("get", "/health");
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ service: "api-gateway", status: "ok" });
});

test("allows only the frontend address through CORS", async () => {
  const res = await send("get", "/health").set("Origin", "http://evil.test");
  expect(res.headers["access-control-allow-origin"]).toBe(frontendUrl);
});

test("unknown routes return 404 as JSON", async () => {
  const res = await send("get", "/api/unknown");
  expect(res.status).toBe(404);
  expect(res.body).toEqual({ error: "Not found" });
});

test("returns 502 when a service is down", async () => {
  const down = "http://127.0.0.1:1";
  const broken = createApp({
    userServiceUrl: down,
    catalogServiceUrl: down,
    orderServiceUrl: down,
    frontendUrl,
    jwtSecret,
  });
  const res = await request(broken).get("/api/books");
  expect(res.status).toBe(502);
  expect(res.body).toEqual({ error: "Service unavailable" });
});

describe("forwarding", () => {
  test("sends the body and removes /api", async () => {
    const res = await send("post", "/api/auth/login").send({ email: "a@example.com" });
    expect(res.body).toMatchObject({
      service: "users",
      method: "POST",
      url: "/auth/login",
      body: '{"email":"a@example.com"}',
    });
  });

  test("keeps the search part of the address", async () => {
    const res = await send("get", "/api/books?search=harry%20potter&sort=price");
    expect(res.body).toMatchObject({
      service: "catalog",
      url: "/books?search=harry%20potter&sort=price",
    });
  });
});

test("forwards /api/books/admin with its search and the administrator's headers", async () => {
  const res = await send("get", "/api/books/admin?active=false", tokenFor("ADMIN"));
  expect(res.body).toMatchObject({
    service: "catalog",
    url: "/books/admin?active=false",
    userId: "user-1",
    role: "ADMIN",
  });
});

describe("token check", () => {
  test("tells the service who the user is", async () => {
    const res = await send("get", "/api/users/me", tokenFor("CUSTOMER"));
    expect(res.body).toMatchObject({
      service: "users",
      url: "/users/me",
      userId: "user-1",
      role: "CUSTOMER",
    });
  });

  test.each([
    ["no token", undefined],
    ["a broken token", "not-a-token"],
    ["a token signed with another secret", tokenFor("ADMIN", "x".repeat(40))],
    ["an expired token", tokenFor("CUSTOMER", jwtSecret, { expiresIn: -10 })],
    ["an unknown role", tokenFor("BOSS")],
    ["an unsigned token", jwt.sign({ role: "ADMIN" }, "", { algorithm: "none", subject: "user-1" })],
  ])("rejects %s", async (_name, token) => {
    const res = await send("get", "/api/users/me", token);
    expect(res.status).toBe(401);
  });

  test("ignores user headers sent by the client", async () => {
    const fake = { "x-user-id": "someone-else", x_user_id: "someone-else", "x-user-role": "ADMIN" };
    const open = await send("get", "/api/books").set(fake);
    expect(open.body).toMatchObject({ userId: null, role: null });
    const mine = await send("get", "/api/users/me", tokenFor("CUSTOMER")).set(fake);
    expect(mine.body).toMatchObject({ userId: "user-1", role: "CUSTOMER" });
  });
});

describe("who may do what", () => {
  const rules: [Method, string, number, number, number][] = [
    // method, address, visitor, customer, administrator
    ["get", "/api/books", 200, 200, 200],
    ["get", "/api/books/5", 200, 200, 200],
    ["post", "/api/books", 401, 403, 200],
    ["put", "/api/books/5", 401, 403, 200],
    ["delete", "/api/books/5", 401, 403, 200],
    ["get", "/api/books/admin", 401, 403, 200],
    ["get", "/api/books/admin/5", 401, 403, 200],
    ["get", "/api/books/%61dmin", 401, 403, 200],
    ["post", "/api/books/stock/reduce", 404, 404, 404],
    ["post", "/api/books/%73tock/reduce", 404, 404, 404],
    ["get", "/api/books/5/reviews", 200, 200, 200],
    ["post", "/api/books/5/reviews", 401, 200, 200],
    ["post", "/api/books/covers", 401, 403, 200],
    ["post", "/api/books/genres", 401, 403, 200],
    ["get", "/api/users/me", 401, 200, 200],
    ["get", "/api/cart", 401, 200, 403],
    ["post", "/api/cart/items", 401, 200, 403],
    ["get", "/api/orders", 401, 200, 200],
    ["get", "/api/orders/7", 401, 200, 200],
    ["post", "/api/orders", 401, 200, 403],
    ["post", "/api/orders/7/pay", 401, 200, 403],
    ["get", "/api/orders/admin", 401, 403, 200],
    ["get", "/api/orders/%61dmin", 401, 403, 200],
    ["patch", "/api/orders/7/status", 401, 403, 200],
  ];

  test.each(rules)("%s %s: %i, %i, %i", async (method, path, visitor, customer, admin) => {
    expect((await send(method, path)).status).toBe(visitor);
    expect((await send(method, path, tokenFor("CUSTOMER"))).status).toBe(customer);
    expect((await send(method, path, tokenFor("ADMIN"))).status).toBe(admin);
  });

  test.each(["/api/books/%2e%2e/orders", "/api/books//stock", "/api/books/x%2fstock", "/api/books/%zz"])(
    "refuses the tricky address %s",
    async (path) => {
      expect((await send("get", path)).status).toBe(400);
    },
  );
});
