import jwt from "jsonwebtoken";

export type Role = "CUSTOMER" | "ADMIN";

export interface LoggedInUser {
  id: string;
  role: Role;
}

// Returns null when the token is missing, expired, changed or not ours.
export function readToken(token: string, secret: string): LoggedInUser | null {
  try {
    const data = jwt.verify(token, secret, { algorithms: ["HS256"] });
    if (typeof data === "string" || !data.sub) return null;
    if (data.role !== "CUSTOMER" && data.role !== "ADMIN") return null;
    return { id: data.sub, role: data.role };
  } catch {
    return null;
  }
}