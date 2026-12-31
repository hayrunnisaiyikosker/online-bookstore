import { createApp } from "./app";
import { loadConfig } from "./config/env";

const config = loadConfig();

const server = createApp(config).listen(config.port, (error) => {
  if (error) throw error;
  console.log(`API Gateway running on http://localhost:${config.port}`);
});

const stop = () => server.close(() => process.exit(0));
process.on("SIGINT", stop);
process.on("SIGTERM", stop);