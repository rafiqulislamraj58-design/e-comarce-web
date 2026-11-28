import { Router } from "express";
import {
  createInquiry,
  getAllInquiries,
  updateInquiryStatus,
  deleteInquiry,
} from "./wholesale.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { createRateLimiter } from "../../middlewares/rateLimiter.js";

// Public Route: /api/v1/wholesale
export const publicWholesaleRoutes = Router();
publicWholesaleRoutes.post("/", createRateLimiter({ windowMs: 60 * 60 * 1000, max: 5 }), createInquiry);

// Admin Routes: /api/v1/admin/wholesale
export const adminWholesaleRoutes = Router();
adminWholesaleRoutes.use(authenticate, authorize("admin"));
adminWholesaleRoutes.get("/", getAllInquiries);
adminWholesaleRoutes.patch("/:id/status", updateInquiryStatus);
adminWholesaleRoutes.delete("/:id", deleteInquiry);