import mongoose from "mongoose";
import { createApp } from "./app";
import { loadConfig } from "./config";
import { User } from "./models/user";

const isDatabaseConnected = () =>
  mongoose.connection.readyState === mongoose.ConnectionStates.connected;

async function main() {
  const config = loadConfig();
  await mongoose.connect(config.mongoUrl, { serverSelectionTimeoutMS: 5000 });
  await User.init(); // makes sure the unique email index exists
  console.log("Connected to MongoDB");

  const app = createApp({ isDatabaseConnected, jwtSecret: config.jwtSecret });
  const server = app.listen(config.port, (error) => {
    if (error) throw error;
    console.log(`User Service running on http://localhost:${config.port}`);
  });

  const stop = () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

main().catch((error: Error) => {
  console.error(`User Service could not start: ${error.message}`);
  process.exit(1);
});