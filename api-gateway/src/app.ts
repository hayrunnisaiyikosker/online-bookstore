import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { checkPath } from "./middleware/checkpath";
import { removeUserHeaders } from "./middleware/removeUserHeaders";
import { apiRoutes, type ApiOptions } from "./routes/api.routes";
import { checkBody } from "./middleware/checkbody";
import { authLimit, generalLimit } from "./middleware/rateLimit";
import swaggerUi from "swagger-ui-express";
import { openapi } from "./docs/open-api";

export interface GatewayOptions extends ApiOptions {
  frontendUrl: string;
}

export function createApp({ frontendUrl, ...apiOptions }: GatewayOptions) {
  const app = express();
  app.enable("case sensitive routing");

  app.use(
    pinoHttp({
      enabled: process.env.NODE_ENV !== "test",
      redact: ["req.headers.authorization", "req.headers.cookie"],
    }),
  );
  app.use(helmet());
  app.use(cors({ origin: frontendUrl }));
  app.use(removeUserHeaders);
  app.use(checkPath);

  app.get("/health", (_req, res) => {
    res.json({ service: "api-gateway", status: "ok" });
  });
    app.get("/openapi.json", (_req, res) => {
    res.json(openapi);
  });
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));
    app.get("/openapi.json", (_req, res) => {
    res.json(openapi);
  });
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));
  app.use("/api", generalLimit());
  app.use("/api/auth", authLimit());
  app.use("/api", checkBody);

  // Do not add express.json() to the gateway: it would consume the request
  // body before it can be forwarded.
  app.use("/api", apiRoutes(apiOptions));

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
}