import request from "supertest";
import { createApp } from "../src/app";

const appWith = (connected: boolean) =>
  createApp({ isDatabaseConnected: () => connected, jwtSecret: "x".repeat(32) });

test("GET /health returns 503 while MongoDB is disconnected", async () => {
  const res = await request(appWith(false)).get("/health");
  expect(res.status).toBe(503);
  expect(res.body.database).toBe("disconnected");
});

test("GET /health returns 200 when MongoDB is connected", async () => {
  const res = await request(appWith(true)).get("/health");
  expect(res.status).toBe(200);
  expect(res.body).toEqual({
    service: "user-service",
    status: "ok",
    database: "connected",
  });
});

test("unknown routes return 404 as JSON", async () => {
  const res = await request(appWith(true)).get("/nothing-here");
  expect(res.status).toBe(404);
  expect(res.body).toEqual({ error: "Not found" });
});
