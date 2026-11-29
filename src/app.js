
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import passport from "./config/passport.js";

import { env } from "./config/env.js";
import { ApiError } from "./utils/ApiError.js";
import { errorHandler } from "./middlewares/errorHandler.js";

// Routes
import authRoutes from "./models/auth/auth.routes.js";

import {
  publicCategoryRoutes,
  adminCategoryRoutes,
} from "./models/categories/category.routes.js";

import {
  publicProductRoutes,
  adminProductRoutes,
} from "./models/products/product.routes.js";

import uploadRoutes from "./models/uploads/upload.routes.js";
import cartRoutes from "./models/cart/cart.routes.js";

import {
  customerOrderRoutes,
  adminOrderRoutes,
} from "./models/orders/order.routes.js";

import {
  customerPaymentRoutes,
  adminPaymentRoutes,
} from "./models/payments/payment.routes.js";

import {
  publicWholesaleRoutes,
  adminWholesaleRoutes,
} from "./models/wholesale/wholesale.routes.js";

import {
  publicSettingsRoutes,
  adminSettingsRoutes,
} from "./models/settings/settings.routes.js";

import adminDashboardRoutes from "./models/dashboard/dashboard.routes.js";

const app = express();

// ==========================================
// TRUST PROXY (Render)
// ==========================================

app.set("trust proxy", 1);

// ==========================================
// CORS CONFIGURATION
// ==========================================

const allowedOrigins = [
  env.CLIENT_URL,
  ...(env.NODE_ENV !== "production"
    ? ["http://localhost:3000"]
    : []),
]
  .filter(Boolean)
  .map((url) => new URL(url).origin);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      let normalizedOrigin;

      try {
        normalizedOrigin = new URL(origin).origin;
      } catch {
        return callback(new Error("Invalid request origin"));
      }

      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(
        new Error(`CORS blocked for origin: ${origin}`)
      );
    },

    credentials: true,

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Accept",
    ],

    optionsSuccessStatus: 204,
  })
);

// ==========================================
// SECURITY
// ==========================================

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);

// ==========================================
// BODY PARSING
// ==========================================

app.use(express.json({ limit: "16kb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "16kb",
  })
);

// ==========================================
// COOKIE PARSER
// IMPORTANT: Before Routes
// ==========================================

app.use(cookieParser());

// ==========================================
// PASSPORT
// ==========================================

app.use(passport.initialize());

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/v1/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Moment Borka API is running smoothly",
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// AUTH ROUTES
// ==========================================

app.use("/api/v1/auth", authRoutes);

// ==========================================
// ORDER ROUTES
// ==========================================

app.use("/api/v1/orders", customerOrderRoutes);
app.use("/api/v1/admin/orders", adminOrderRoutes);

// ==========================================
// CATEGORY ROUTES
// ==========================================

app.use("/api/v1/categories", publicCategoryRoutes);
app.use("/api/v1/admin/categories", adminCategoryRoutes);

// ==========================================
// PRODUCT ROUTES
// ==========================================

app.use("/api/v1/products", publicProductRoutes);
app.use("/api/v1/admin/products", adminProductRoutes);

// ==========================================
// UPLOAD ROUTES
// ==========================================

app.use("/api/v1/admin/upload", uploadRoutes);

// ==========================================
// CART ROUTES
// ==========================================

app.use("/api/v1/cart", cartRoutes);

// ==========================================
// PAYMENT ROUTES
// ==========================================

app.use("/api/v1/payments", customerPaymentRoutes);
app.use("/api/v1/admin/payments", adminPaymentRoutes);

// ==========================================
// SETTINGS ROUTES
// ==========================================

app.use("/api/v1/settings", publicSettingsRoutes);
app.use("/api/v1/admin/settings", adminSettingsRoutes);

// ==========================================
// DASHBOARD ROUTES
// ==========================================

app.use("/api/v1/admin/dashboard", adminDashboardRoutes);

// ==========================================
// WHOLESALE ROUTES
// ==========================================

app.use("/api/v1/wholesale", publicWholesaleRoutes);
app.use("/api/v1/admin/wholesale", adminWholesaleRoutes);

// ==========================================
// 404 HANDLER
// ==========================================

app.use((req, res, next) => {
  next(
    new ApiError(404, `Route not found: ${req.originalUrl}`)
  );
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use(errorHandler);

export default app;
