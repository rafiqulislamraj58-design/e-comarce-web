import { z } from "zod";

export const addToCartSchema = z.object({
  productId: z.string({ required_error: "Product ID is required" }).trim().min(1),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").default(1),
  selectedSize: z.string().trim().optional().default(""),
  selectedColor: z.string().trim().optional().default(""),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce
    .number({ required_error: "Quantity is required" })
    .int()
    .min(1, "Quantity must be at least 1"),
});