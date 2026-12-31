import mongoose from "mongoose";
import { createAdmin } from "./admin";
import { required } from "./config";
import { User } from "./models/user";

async function main() {
  await mongoose.connect(required("MONGO_URL"), { serverSelectionTimeoutMS: 5000 });
  await User.init();
  const email = required("ADMIN_EMAIL");
  const result = await createAdmin(email, required("ADMIN_PASSWORD"));
  console.log(`Administrator ${email} ${result}`);
}

main()
  .catch((error: Error) => {
    console.error(`Could not create the administrator: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
