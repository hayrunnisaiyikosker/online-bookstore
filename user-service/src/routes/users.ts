import { Router } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { User, toProfile } from "../models/user";

const text = z.string().trim().min(1).max(200);

// Every field is optional: only the ones that are sent get changed.
// Email and role are not listed, so they cannot be changed here.
const updateBody = z.object({
  fullName: z.string().trim().min(1).max(100).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{6,20}$/, "Invalid phone number")
    .optional(),
  addresses: z
    .array(z.object({ line: text, city: text, postalCode: text, country: text }))
    .max(10)
    .optional(),
  preferences: z
    .record(
      z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,49}$/),
      z.union([z.string().max(200), z.number(), z.boolean()]),
    )
    .optional(),
});

export function userRoutes() {
  const router = Router();

  // The gateway checks the token and then sends the user ID in this header.
  router.use((req, res, next) => {
    const userId = req.header("x-user-id");
    if (!userId || !isValidObjectId(userId)) {
      res.status(401).json({ error: "Not logged in" });
      return;
    }
    res.locals.userId = userId;
    next();
  });

  router.get("/me", async (_req, res) => {
    const user = await User.findById(res.locals.userId);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json({ user: toProfile(user) });
  });

  router.put("/me", async (req, res) => {
    const changes = updateBody.parse(req.body);
    const user = await User.findById(res.locals.userId);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    user.set(changes);
    await user.save();
    res.json({ user: toProfile(user) });
  });

  return router;
}
