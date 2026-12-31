function required(name: string): string {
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
    port: Number(process.env.PORT ?? 8080),
    userServiceUrl: required("USER_SERVICE_URL"),
    catalogServiceUrl: required("CATALOG_SERVICE_URL"),
    orderServiceUrl: required("ORDER_SERVICE_URL"),
    jwtSecret,
    frontendUrl: required("FRONTEND_URL"),
  };
}