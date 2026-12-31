export function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

export function loadConfig() {
  const jwtSecret = required("JWT_SECRET");
  if (jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must have at least 32 characters");
  }

  return {
    port: Number(process.env.PORT ?? 3001),
    mongoUrl: required("MONGO_URL"),
    jwtSecret,
  };
}