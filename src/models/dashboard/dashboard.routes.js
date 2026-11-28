import { Router } from "express";
import { getDashboardStats } from "./dashboard.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";

const router = Router();

router.use(authenticate, authorize("admin"));
router.get("/stats", getDashboardStats);

export default router;