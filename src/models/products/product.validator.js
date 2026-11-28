import { z } from "zod";

export const createProductSchema = z
  .object({
    name: z
      .string({ required_error: "Product name is required" })
      .trim()
      .min(2, "Product name must be at least 2 characters")
      .max(120, "Product name cannot exceed 120 characters"),
    description: z.string().trim().max(2000).optional().default(""),
    category: z.string({ required_error: "Category ID is required" }).trim().min(1),
    images: z.array(z.string().trim()).optional().default([]),
    sku: z
      .string({ required_error: "SKU is required" })
      .trim()
      .min(2, "SKU must be at least 2 characters")
      .max(50),
    price: z.coerce.number({ required_error: "Price is required" }).min(0),
    discountPrice: z.coerce.number().min(0).nullable().optional().default(null),
    stock: z.coerce.number().int().min(0).default(0),
    sizes: z.array(z.string().trim()).optional().default([]),
    colors: z.array(z.string().trim()).optional().default([]),
    isFeatured: z.boolean().optional().default(false),
    isActive: z.boolean().optional().default(true),
  })
  .refine(
    (data) =>
      data.discountPrice === null ||
      data.discountPrice === undefined ||
      data.discountPrice < data.price,
    {
      message: "Discount price must be less than regular price",
      path: ["discountPrice"],
    }
  );

export const updateProductSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  category: z.string().trim().min(1).optional(),
  images: z.array(z.string().trim()).optional(),
  sku: z.string().trim().min(2).max(50).optional(),
  price: z.coerce.number().min(0).optional(),
  discountPrice: z.coerce.number().min(0).nullable().optional(),
  stock: z.coerce.number().int().min(0).optional(),
  sizes: z.array(z.string().trim()).optional(),
  colors: z.array(z.string().trim()).optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});