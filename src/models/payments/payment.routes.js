import { Router } from "express";
import {
  submitPayment,
  getMyPayments,
  getAllPaymentsForAdmin,
  verifyPayment,
  rejectPayment,
} from "./payment.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";

// Customer Routes: /api/v1/payments
export const customerPaymentRoutes = Router();
customerPaymentRoutes.use(authenticate);
customerPaymentRoutes.post("/submit", submitPayment);
customerPaymentRoutes.get("/my-payments", getMyPayments);

// Admin Routes: /api/v1/admin/payments
export const adminPaymentRoutes = Router();
adminPaymentRoutes.use(authenticate, authorize("admin"));
adminPaymentRoutes.get("/", getAllPaymentsForAdmin);
adminPaymentRoutes.patch("/:id/verify", verifyPayment);
adminPaymentRoutes.patch("/:id/reject", rejectPayment);