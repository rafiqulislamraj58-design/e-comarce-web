import { Router } from "express";
import {
  createOrder,
  getMyOrders,
  getCustomerOrderById,
  getAllOrdersForAdmin,
  getAdminOrderById,
  updateOrderStatus,
} from "./order.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";

// Customer Routes: /api/v1/orders
export const customerOrderRoutes = Router();
customerOrderRoutes.use(authenticate);
customerOrderRoutes.post("/", createOrder);
customerOrderRoutes.get("/my-orders", getMyOrders);
customerOrderRoutes.get("/:id", getCustomerOrderById);

// Admin Routes: /api/v1/admin/orders
export const adminOrderRoutes = Router();
adminOrderRoutes.use(authenticate, authorize("admin"));
adminOrderRoutes.get("/", getAllOrdersForAdmin);
adminOrderRoutes.get("/:id", getAdminOrderById);
adminOrderRoutes.patch("/:id/status", updateOrderStatus);