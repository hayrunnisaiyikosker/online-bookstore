import { Router, type RequestHandler } from "express";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { serviceProxy } from "../proxy/serviceProxy";

export interface ApiOptions {
  userServiceUrl: string;
  catalogServiceUrl: string;
  orderServiceUrl: string;
  jwtSecret: string;
}

const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Not found" });
};

// Who may do what. The first rule that matches a request decides.
export function apiRoutes(options: ApiOptions) {
  const router = Router({ caseSensitive: true });

  const loggedIn = authenticate(options.jwtSecret);
  const adminOnly = [loggedIn, authorize("ADMIN")];
  const customerOnly = [loggedIn, authorize("CUSTOMER")];

  const userService = serviceProxy(options.userServiceUrl);
  const catalogService = serviceProxy(options.catalogServiceUrl);
  const orderService = serviceProxy(options.orderServiceUrl);

  // Accounts
  router.use("/auth", userService);
  router.use("/users", loggedIn, userService);

  // Books: everyone can look, only administrators can change them.
  // Stock is changed by the Order Service directly, never from outside.
  // /books/admin shows inactive books and stock counts, so it is not public.
  const adminBooks = Router().use(adminOnly, catalogService);
  router.use("/books/:section", (req, res, next) => {
    const section = req.params.section.toLowerCase();
    if (section === "stock") notFound(req, res, next);
    else if (section === "admin") adminBooks(req, res, next);
    else next();
  });
  router.get("/books{/*path}", catalogService);
  router.post("/books/:id/reviews", loggedIn, catalogService);
  router.use("/books", adminOnly, catalogService);

  // Cart and orders: customers buy and pay, administrators update orders.
  router.use("/cart", customerOnly, orderService);
  const adminOrders = Router().use(adminOnly, orderService);
  router.use("/orders/:section", (req, res, next) => {
    if (req.params.section.toLowerCase() === "admin") adminOrders(req, res, next);
    else next();
  });
  router.get("/orders{/*path}", loggedIn, orderService);
  router.post("/orders", customerOnly, orderService);
  router.post("/orders/:id/pay", customerOnly, orderService);
  router.use("/orders", adminOnly, orderService);

  return router;
}