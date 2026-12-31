// The API documentation, shown at http://localhost:3001/docs

const json = (schema: object) => ({ content: { "application/json": { schema } } });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const user = (name: string) => ({
  type: "object",
  required: ["user"],
  properties: { user: ref(name) },
});
const error = (description: string) => ({ description, ...json(ref("Error")) });

const email = { type: "string", format: "email", example: "test@example.com" };
const password = { type: "string", minLength: 8, example: "password123" };
const fullName = { type: "string", minLength: 1, maxLength: 100, example: "Test User" };
const phone = { type: "string", example: "+90 555 123 4567" };
const addresses = { type: "array", maxItems: 10, items: ref("Address") };
const preferences = {
  type: "object",
  additionalProperties: {
    oneOf: [{ type: "string" }, { type: "number" }, { type: "boolean" }],
  },
  example: { favouriteGenre: "Fantasy", newsletter: true },
};

const publicUser = {
  id: { type: "string", example: "6b2ecdb15d20e97183392049" },
  fullName,
  email,
  role: { type: "string", enum: ["CUSTOMER", "ADMIN"] },
};

export const openapi = {
  openapi: "3.0.3",
  info: {
    title: "BookNest User Service",
    version: "1.0.0",
    description:
      "Accounts and profiles. The website reaches these addresses through the API Gateway, " +
      "with /api in front. The gateway checks the login token and sends the user ID in x-user-id.",
  },
  tags: [{ name: "Accounts" }, { name: "Profile" }, { name: "Status" }],
  paths: {
    "/auth/register": {
      post: {
        tags: ["Accounts"],
        summary: "Create a customer account",
        requestBody: { required: true, ...json(ref("Register")) },
        responses: {
          201: { description: "Account created", ...json(user("PublicUser")) },
          400: error("A field is missing or invalid"),
          409: error("Email is already registered"),
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Accounts"],
        summary: "Log in and get a token that lasts 1 hour",
        requestBody: { required: true, ...json(ref("Login")) },
        responses: {
          200: {
            description: "Logged in",
            ...json({
              type: "object",
              required: ["token", "user"],
              properties: { token: { type: "string" }, user: ref("PublicUser") },
            }),
          },
          400: error("A field is missing or invalid"),
          401: error("Wrong email or password"),
        },
      },
    },
    "/users/me": {
      get: {
        tags: ["Profile"],
        summary: "See your own profile",
        security: [{ userId: [] }],
        responses: {
          200: { description: "Your profile", ...json(user("Profile")) },
          401: error("Not logged in"),
          404: error("User not found"),
        },
      },
      put: {
        tags: ["Profile"],
        summary: "Change your own profile",
        description: "Send only the fields you want to change. Email and role cannot be changed.",
        security: [{ userId: [] }],
        requestBody: { required: true, ...json(ref("ProfileChanges")) },
        responses: {
          200: { description: "The changed profile", ...json(user("Profile")) },
          400: error("A field is invalid"),
          401: error("Not logged in"),
          404: error("User not found"),
        },
      },
    },
    "/health": {
      get: {
        tags: ["Status"],
        summary: "Is the service running and connected to MongoDB?",
        responses: {
          200: { description: "Yes", ...json(ref("Health")) },
          503: { description: "MongoDB is not connected", ...json(ref("Health")) },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      userId: {
        type: "apiKey",
        in: "header",
        name: "x-user-id",
        description: "The user's ID. In the real system only the gateway sends this.",
      },
    },
    schemas: {
      Register: {
        type: "object",
        required: ["fullName", "email", "password"],
        properties: { fullName, email, password },
      },
      Login: {
        type: "object",
        required: ["email", "password"],
        properties: { email, password: { type: "string", example: "password123" } },
      },
      PublicUser: {
        type: "object",
        required: ["id", "fullName", "email", "role"],
        properties: publicUser,
      },
      Profile: {
        type: "object",
        properties: {
          ...publicUser,
          phone: { ...phone, nullable: true },
          addresses,
          preferences,
          createdAt: { type: "string", format: "date-time" },
        },
      },
      ProfileChanges: {
        type: "object",
        properties: { fullName, phone, addresses, preferences },
      },
      Address: {
        type: "object",
        required: ["line", "city", "postalCode", "country"],
        properties: {
          line: { type: "string", example: "1 Book Street" },
          city: { type: "string", example: "Izmir" },
          postalCode: { type: "string", example: "35000" },
          country: { type: "string", example: "Turkey" },
        },
      },
      Health: {
        type: "object",
        properties: {
          service: { type: "string", example: "user-service" },
          status: { type: "string", enum: ["ok", "unavailable"] },
          database: { type: "string", enum: ["connected", "disconnected"] },
        },
      },
      Error: {
        type: "object",
        required: ["error"],
        properties: {
          error: { type: "string", example: "Invalid data" },
          details: {
            type: "array",
            description: "Only for invalid fields",
            items: {
              type: "object",
              properties: { field: { type: "string" }, message: { type: "string" } },
            },
          },
        },
      },
    },
  },
};
