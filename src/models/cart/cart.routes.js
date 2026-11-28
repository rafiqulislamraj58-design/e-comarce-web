import { Router } from "express";
import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} from "./cart.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";

const router = Router();

// সব Cart Route-এর জন্য ইউজারকে লগইন থাকতে হবে
router.use(authenticate);

router.get("/", getCart);
router.post("/items", addToCart);
router.patch("/items/:itemId", updateCartItem);
router.delete("/items/:itemId", removeCartItem);
router.delete("/", clearCart);

export default router;