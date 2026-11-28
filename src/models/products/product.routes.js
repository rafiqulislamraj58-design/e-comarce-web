import { Router } from "express";
import {
  createProduct,
  getProducts,
  getProductById,
  getProductBySlug,
  updateProduct,
  deleteProduct,
} from "./product.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";

// Public Routes: /api/v1/products
export const publicProductRoutes = Router();
publicProductRoutes.get("/", getProducts);
publicProductRoutes.get("/slug/:slug", getProductBySlug);
publicProductRoutes.get("/:id", getProductById);

// Admin Routes: /api/v1/admin/products
export const adminProductRoutes = Router();
adminProductRoutes.use(authenticate, authorize("admin"));
adminProductRoutes.post("/", createProduct);
adminProductRoutes.patch("/:id", updateProduct);
adminProductRoutes.delete("/:id", deleteProduct);