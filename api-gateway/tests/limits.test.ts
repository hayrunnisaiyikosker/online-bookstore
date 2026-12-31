import http from "node:http";
import type { AddressInfo } from "node:net";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "../src/app";

const jwtSecret = "test-secret-that-is-long-enough-1234";
let service: http.Server;
let app: ReturnType<typeof createApp>;

// A small fake service that answers 200 and says how much data it received.
beforeAll(async () => {
  service = http.createServer((req, res) => {
    let received = 0;
    req.on("data", (chunk) => (received += chunk.length));
    req.on("end", () => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ received }));
    });
  });
  await new Promise<void>((done) => service.listen(0, "127.0.0.1", done));
});

// A new gateway for each test, so that the counters start at zero.
beforeEach(() => {
  const url = `http://127.0.0.1:${(service.address() as AddressInfo).port}`;
  app = createApp({
    userServiceUrl: url,
    catalogServiceUrl: url,
    orderServiceUrl: url,
    frontendUrl: "http://localhost:5173",
    jwtSecret,
  });
});

afterAll(async () => {
  service.closeAllConnections();
  await new Promise((done) => service.close(done));
});

const login = () => request(app).post("/api/auth/login").send({ email: "a@example.com" });

async function statuses(count: number, send: () => request.Test) {
  const result: number[] = [];
  for (let i = 0; i < count; i++) result.push((await send()).status);
  return result;
}

describe("rate limits", () => {
  test("allows 10 logins per minute and stops the 11th", async () => {
    expect(await statuses(10, login)).toEqual(Array(10).fill(200));
    const res = await login();
    expect(res.status).toBe(429);
    expect(res.body).toEqual({ error: "Too many requests, please wait a minute" });
  });

  test("still shows books after too many logins", async () => {
    await statuses(11, login);
    expect((await request(app).get("/api/books")).status).toBe(200);
  });

  test("allows 300 requests per minute in total, but never limits /health", async () => {
    const books = await statuses(301, () => request(app).get("/api/books"));
    expect(books.slice(0, 300)).toEqual(Array(300).fill(200));
    expect(books[300]).toBe(429);
    expect((await request(app).get("/health")).status).toBe(200);
  });
});

describe("request checks", () => {
  const post = (type: string, body: string) =>
    request(app).post("/api/auth/register").set("Content-Type", type).send(body);

  test("forwards JSON of up to 100 KB completely", async () => {
    const body = JSON.stringify("a".repeat(100 * 1024 - 2));
    const res = await post("application/json", body);
    expect(res.status).toBe(200);
    expect(res.body.received).toBe(100 * 1024);
  });

  test("refuses more than 100 KB", async () => {
    const res = await post("application/json", JSON.stringify("a".repeat(100 * 1024)));
    expect(res.status).toBe(413);
  });

  test("refuses data that is not JSON", async () => {
    expect((await post("text/plain", "hello")).status).toBe(415);
  });

  test("accepts book covers of up to 2 MB, but only images", async () => {
    const token = jwt.sign({ role: "ADMIN" }, jwtSecret, { subject: "user-1" });
    const upload = (type: string, size: number) =>
      request(app)
        .post("/api/books/covers")
        .set("Authorization", `Bearer ${token}`)
        .set("Content-Type", type)
        .send(Buffer.alloc(size));
    const twoMegabytes = 2 * 1024 * 1024;
    const res = await upload("image/png", twoMegabytes);
    expect(res.status).toBe(200);
    expect(res.body.received).toBe(twoMegabytes);
    // Only says that 1 byte too many is coming; the gateway must refuse it without waiting.
    const tooBig = await upload("image/png", 0).set("Content-Length", String(twoMegabytes + 1));
    expect(tooBig.status).toBe(413);    expect((await upload("text/html", 10)).status).toBe(415);
  });

  test("refuses data of unknown size", async () => {
    const req = request(app).post("/api/auth/register").set("Content-Type", "application/json");
    req.write("{}"); // writing in pieces sends no size
    const res = await req;
    expect(res.status).toBe(411);
  });
});
