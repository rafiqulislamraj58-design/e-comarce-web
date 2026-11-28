import { Router } from "express";
import {
  register,
  login,
  getMe,
  refresh,
  logout,
  logoutAll,
  changePassword,
} from "./auth.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { authRateLimiter } from "../../middlewares/rateLimiter.js";

const router = Router();

router.post("/register", authRateLimiter, register);
router.post("/login", authRateLimiter, login);
router.post("/refresh", authRateLimiter, refresh);
router.post("/logout", logout);
router.post("/logout-all", authenticate, logoutAll);
router.post("/change-password", authenticate, changePassword);
router.get("/me", authenticate, getMe);

// RBAC Test Route (শুধু Admin ঢুকতে পারবে)
router.get("/admin-check", authenticate, authorize("admin"), (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome Admin! RBAC is working properly.",
    admin: {
      id: req.user._id,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

export default router;