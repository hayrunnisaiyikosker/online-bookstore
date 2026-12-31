import request from "supertest";
import { createApp } from "../src/app";

const app = createApp({
  isDatabaseConnected: () => true,
  jwtSecret: "test-secret-that-is-long-enough-1234",
});

test("shows the documentation page", async () => {
  const res = await request(app).get("/docs/");
  expect(res.status).toBe(200);
  expect(res.text).toContain("swagger-ui");
});

test("every documented address exists", async () => {
  const { paths } = (await request(app).get("/openapi.json")).body;
  expect(Object.keys(paths)).toContain("/auth/login");
  for (const [path, methods] of Object.entries<object>(paths)) {
    for (const method of Object.keys(methods) as ("get" | "post" | "put")[]) {
      // Without data or a login these answer 400 or 401, but never 404.
      expect((await request(app)[method](path)).status).not.toBe(404);
    }
  }
});
