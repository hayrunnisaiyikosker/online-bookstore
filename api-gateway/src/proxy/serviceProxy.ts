import type { Request } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";

// Forwards a request to a service, without the /api part of the address.
export function serviceProxy(target: string) {
  return createProxyMiddleware<Request>({
    target,
    changeOrigin: true,
    pathRewrite: (_path, req) => req.originalUrl.replace(/^\/api/, ""),
    on: {
      error: (_error, _req, res) => {
        if ("writeHead" in res && !res.headersSent) {
          res.writeHead(502, { "Content-Type": "application/json" });
        }
        res.end(JSON.stringify({ error: "Service unavailable" }));
      },
    },
  });
}