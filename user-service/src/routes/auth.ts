import bcrypt from "bcryptjs";
import { Router } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { User, toPublicUser } from "../models/user";

export const HASH_ROUNDS = 12;

// Compared against when the email is unknown, so that both kinds of failed
// login take about the same time.
const UNKNOWN_USER_HASH = bcrypt.hashSync("no-such-user", HASH_ROUNDS);

const email = z.string().trim().toLowerCase().pipe(z.email());

export const registerBody = z.object({
  fullName: z.string().trim().min(1).max(100),
  email,
  password: z
    .string()
    .min(8)
    .refine((value) => Buffer.byteLength(value) <= 72, "Password is too long"), // bcrypt ignores anything after 72 bytes
});

const loginBody = z.object({ email, password: z.string().min(1) });

function isDuplicateKeyError(error: unknown) {
  return error instanceof Error && "code" in error && error.code === 11000;
}

export function authRoutes(jwtSecret: string) {
  const router = Router();

  router.post("/register", async (req, res) => {
    const { fullName, email, password } = registerBody.parse(req.body);
    const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);
    try {
      // The role is never read from the request, so nobody can register as an
      // administrator.
      const user = await User.create({ fullName, email, passwordHash });
      res.status(201).json({ user: toPublicUser(user) });
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      res.status(409).json({ error: "Email is already registered" });
    }
  });

  router.post("/login", async (req, res) => {
    const { email, password } = loginBody.parse(req.body);
    const user = await User.findOne({ email });
    const matches = await bcrypt.compare(password, user?.passwordHash ?? UNKNOWN_USER_HASH);
    if (!user || !matches) {
      res.status(401).json({ error: "Wrong email or password" });
      return;
    }
    const token = jwt.sign({ role: user.role }, jwtSecret, {
      algorithm: "HS256",
      subject: String(user._id),
      expiresIn: "1h",
    });
    res.json({ token, user: toPublicUser(user) });
  });

  return router;
}