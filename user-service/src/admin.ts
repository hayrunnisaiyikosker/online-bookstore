import bcrypt from "bcryptjs";
import { User } from "./models/user";
import { HASH_ROUNDS, registerBody } from "./routes/auth";

export async function createAdmin(email: string, password: string) {
  const admin = registerBody.parse({ fullName: "Administrator", email, password });

  const existing = await User.findOne({ email: admin.email });
  if (existing?.role === "ADMIN") return "already exists";
  if (existing) throw new Error(`${admin.email} already belongs to a customer`);

  await User.create({
    fullName: admin.fullName,
    email: admin.email,
    passwordHash: await bcrypt.hash(admin.password, HASH_ROUNDS),
    role: "ADMIN",
  });
  return "created";
}
