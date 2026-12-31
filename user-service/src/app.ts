import express from "express";
import { pinoHttp } from "pino-http";
import { errorHandler } from "./models/errors";
import { authRoutes } from "./routes/auth";
import { userRoutes } from "./routes/users";
import swaggerUi from "swagger-ui-express";
import { openapi } from "./docs/open-api";

export interface AppOptions {
  isDatabaseConnected: () => boolean;
  jwtSecret: string;
}

export function createApp({ isDatabaseConnected, jwtSecret }: AppOptions) {
  const app = express();

  app.use(
    pinoHttp({
      enabled: process.env.NODE_ENV !== "test",
      redact: ["req.headers.authorization", "req.headers.cookie"],
    }),
  );
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_req, res) => {
    const connected = isDatabaseConnected();
    res.status(connected ? 200 : 503).json({
      service: "user-service",
      status: connected ? "ok" : "unavailable",
      database: connected ? "connected" : "disconnected",
    });
  });
  
  app.get("/openapi.json", (_req, res) => {
    res.json(openapi);
  });
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));

  app.use("/auth", authRoutes(jwtSecret));
  app.use("/users", userRoutes());

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  app.use(errorHandler);

  return app;
}