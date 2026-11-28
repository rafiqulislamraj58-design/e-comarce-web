import { Router } from "express";
import { getSettings, updateSettings } from "./settings.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";

// Public Route: /api/v1/settings
export const publicSettingsRoutes = Router();
publicSettingsRoutes.get("/", getSettings);

// Admin Route: /api/v1/admin/settings
export const adminSettingsRoutes = Router();
adminSettingsRoutes.use(authenticate, authorize("admin"));
adminSettingsRoutes.patch("/", updateSettings);