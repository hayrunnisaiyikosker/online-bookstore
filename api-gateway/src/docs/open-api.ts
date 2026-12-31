// The API documentation, shown at http://localhost:8080/docs

const json = (schema: object) => ({ content: { "application/json": { schema } } });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const error = (description: string) => ({ description, ...json(ref("Error")) });

const loggedIn = [{ token: [] }];
const notLoggedIn = { 401: error("Not logged in") };
const wrongRole = { ...notLoggedIn, 403: error("Logged in, but with the wrong role") };
const always = {
  429: error("Too many requests"),
  502: error("The service behind the gateway is not running"),
};
const hasBody = {
  413: error("More than 100 KB of data"),
  415: error("The data is not JSON"),
};
const anyBody = { required: true, ...json({ type: "object" }) };
const id = { name: "id", in: "path", required: true, schema: { type: "string" } };

// Requests that another service answers. Its own documentation has the fields.
function forwarded(
  tag: string,
  summary: string,
  { access = {}, body = false, params = [] as object[] } = {},
) {
  const isPublic = Object.keys(access).length === 0;
  return {
    tags: [tag],
    summary,
    description: `Answered by the ${tag === "Books" ? "Book Catalog" : "Order"} Service.`,
    ...(isPublic ? {} : { security: loggedIn }),
    ...(params.length ? { parameters: params } : {}),
    ...(body ? { requestBody: anyBody } : {}),
    responses: {
      "2XX": { description: "Success" },
      ...access,
      ...(body ? hasBody : {}),
      ...always,
    },
  };
}

const account = {
  type: "object",
  properties: {
    id: { type: "string" },
    fullName: { type: "string" },
    email: { type: "string" },
    role: { type: "string", enum: ["CUSTOMER", "ADMIN"] },
  },
};

export const openapi = {
  openapi: "3.0.3",
  info: {
    title: "BookNest API Gateway",
    version: "1.0.0",
    description:
      "The single entry point for the website. The gateway checks the login token and role, " +
      "limits the number of requests, and forwards each request to the right service.\n\n" +
      "To try the protected addresses: log in below, copy the token, press Authorize and paste it.\n\n" +
      "Limits per address: 10 account requests and 300 requests in total per minute.",
  },
  tags: [
    { name: "Accounts" },
    { name: "Books" },
    { name: "Cart" },
    { name: "Orders" },
    { name: "Status" },
  ],
  paths: {
    "/api/auth/register": {
      post: {
        tags: ["Accounts"],
        summary: "Create a customer account",
        requestBody: {
          required: true,
          ...json({
            type: "object",
            required: ["fullName", "email", "password"],
            properties: {
              fullName: { type: "string", example: "Test User" },
              email: { type: "string", format: "email", example: "test@example.com" },
              password: { type: "string", minLength: 8, example: "password123" },
            },
          }),
        },
        responses: {
          201: {
            description: "Account created",
            ...json({ type: "object", properties: { user: account } }),
          },
          400: error("A field is missing or invalid"),
          409: error("Email is already registered"),
          ...hasBody,
          ...always,
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Accounts"],
        summary: "Log in and get a token that lasts 1 hour",
        requestBody: {
          required: true,
          ...json({
            type: "object",
            required: ["email", "password"],
            properties: {
              email: { type: "string", format: "email", example: "test@example.com" },
              password: { type: "string", example: "password123" },
            },
          }),
        },
        responses: {
          200: {
            description: "Logged in",
            ...json({
              type: "object",
              properties: { token: { type: "string" }, user: account },
            }),
          },
          400: error("A field is missing or invalid"),
          401: error("Wrong email or password"),
          ...hasBody,
          ...always,
        },
      },
    },
    "/api/users/me": {
      get: {
        tags: ["Accounts"],
        summary: "See your own profile",
        security: loggedIn,
        responses: { 200: { description: "Your profile" }, ...notLoggedIn, ...always },
      },
      put: {
        tags: ["Accounts"],
        summary: "Change your own name, phone, addresses or preferences",
        security: loggedIn,
        requestBody: {
          required: true,
          ...json({ type: "object", example: { phone: "+90 555 123 4567" } }),
        },
        responses: {
          200: { description: "The changed profile" },
          400: error("A field is invalid"),
          ...notLoggedIn,
          ...hasBody,
          ...always,
        },
      },
    },
    "/api/books": {
      get: forwarded("Books", "Browse and search books (everyone)"),
      post: forwarded("Books", "Add a book (administrator)", { access: wrongRole, body: true }),
    },
    "/api/books/{id}": {
      get: forwarded("Books", "See one book (everyone)", { params: [id] }),
      patch: forwarded("Books", "Change a book (administrator)", {
        access: wrongRole,
        body: true,
        params: [id],
      }),
      delete: forwarded("Books", "Delete a book (administrator)", {
        access: wrongRole,
        params: [id],
      }),
    },
    "/api/books/{id}/reviews": {
      get: forwarded("Books", "See a book's reviews (everyone)", { params: [id] }),
      post: forwarded("Books", "Write a review (logged in)", {
        access: notLoggedIn,
        body: true,
        params: [id],
      }),
    },
    "/api/books/admin": {
      get: forwarded("Books", "See inactive books and stock counts (administrator)", {
        access: wrongRole,
      }),
    },
    "/api/cart": {
      get: forwarded("Cart", "See your cart (customer)", { access: wrongRole }),
    },
    "/api/orders": {
      get: forwarded("Orders", "See your orders", {
        access: notLoggedIn,
      }),
      post: forwarded("Orders", "Check out (customer)", { access: wrongRole, body: true }),
    },
    "/api/orders/admin": {
      get: forwarded("Orders", "See everyone's orders (administrator)", { access: wrongRole }),
    },
    "/api/orders/{id}/pay": {
      post: forwarded("Orders", "Pay for your order in test mode (customer)", {
        access: wrongRole,
        body: true,
        params: [id],
      }),
    },
    "/api/orders/{id}/status": {
      patch: forwarded("Orders", "Change an order's status (administrator)", {
        access: wrongRole,
        body: true,
        params: [id],
      }),
    },
    "/api/orders/{id}": {
      get: forwarded("Orders", "See one order", {
        access: notLoggedIn,
        params: [id],
      }),
    },
    "/health": {
      get: {
        tags: ["Status"],
        summary: "Is the gateway running?",
        responses: { 200: { description: "Yes" } },
      },
    },
  },
  components: {
    securitySchemes: { token: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
    schemas: {
      Error: {
        type: "object",
        required: ["error"],
        properties: { error: { type: "string", example: "Not logged in" } },
      },
    },
  },
};
