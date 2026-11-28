import { Router } from "express";
import {
  createCategory,
  getCategories,
  getCategory,
  updateCategory,
  deleteCategory,
} from "./category.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";

// Public Routes: /api/v1/categories
export const publicCategoryRoutes = Router();
publicCategoryRoutes.get("/", getCategories);
publicCategoryRoutes.get("/:id", getCategory);

// Admin Routes: /api/v1/admin/categories
export const adminCategoryRoutes = Router();
adminCategoryRoutes.use(authenticate, authorize("admin"));
adminCategoryRoutes.post("/", createCategory);
adminCategoryRoutes.patch("/:id", updateCategory);
adminCategoryRoutes.delete("/:id", deleteCategory);