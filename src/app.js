import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import passport from "./config/passport.js";
import { env } from "./config/env.js";
import { ApiError } from "./utils/ApiError.js";
import { errorHandler } from "./middlewares/errorHandler.js";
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

// Security & Parsing Middlewares
app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());
app.use(passport.initialize());

// Health Check Endpoint
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Moment Borka API is running smoothly",
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// API Routes (সব রাউট অবশ্যই 404 Handler-এর ওপরে থাকবে)
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/orders", customerOrderRoutes);
app.use("/api/v1/admin/orders", adminOrderRoutes);
app.use("/api/v1/categories", publicCategoryRoutes);
app.use("/api/v1/admin/categories", adminCategoryRoutes);
app.use("/api/v1/products", publicProductRoutes);
app.use("/api/v1/admin/products", adminProductRoutes);
app.use("/api/v1/admin/upload", uploadRoutes);
app.use("/api/v1/cart", cartRoutes);
app.use("/api/v1/payments", customerPaymentRoutes);
app.use("/api/v1/admin/payments", adminPaymentRoutes);
app.use("/api/v1/settings", publicSettingsRoutes);
app.use("/api/v1/admin/settings", adminSettingsRoutes);
app.use("/api/v1/admin/dashboard", adminDashboardRoutes);

app.use("/api/v1/wholesale", publicWholesaleRoutes);
app.use("/api/v1/admin/wholesale", adminWholesaleRoutes);

// 404 Handler for unknown routes
app.use((req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
});

// Global Error Handler
app.use(errorHandler);

export default app;