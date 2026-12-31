import request from "supertest";
import { createApp } from "../src/app";

const down = "http://127.0.0.1:1";
const app = createApp({
  userServiceUrl: down,
  catalogServiceUrl: down,
  orderServiceUrl: down,
  frontendUrl: "http://localhost:5173",
  jwtSecret: "test-secret-that-is-long-enough-1234",
});

test("shows the documentation page", async () => {
  const res = await request(app).get("/docs/");
  expect(res.status).toBe(200);
  expect(res.text).toContain("swagger-ui");
});

test("the documentation says correctly which addresses need a login", async () => {
  const { paths } = (await request(app).get("/openapi.json")).body;
  expect(Object.keys(paths)).toContain("/api/auth/login");
  type Method = "get" | "post" | "put" | "patch" | "delete";
  for (const [path, methods] of Object.entries<Record<string, { security?: object }>>(paths)) {
    if (path === "/health") continue;
    for (const [method, details] of Object.entries(methods)) {
      const res = await request(app)[method as Method](path.replace("{id}", "5"));
      // 401: needs a login. 502: allowed, but the service is not running here.
      expect([method, path, res.status]).toEqual([method, path, details.security ? 401 : 502]);
    }
  }
});
