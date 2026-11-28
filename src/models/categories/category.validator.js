import { z } from "zod";

export const createCategorySchema = z.object({
  name: z
    .string({ required_error: "Category name is required" })
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(60, "Category name cannot exceed 60 characters"),
  description: z.string().trim().max(500).optional().default(""),
  image: z.string().trim().optional().default(""),
  isActive: z.boolean().optional().default(true),
});

export const updateCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(60, "Category name cannot exceed 60 characters")
    .optional(),
  description: z.string().trim().max(500).optional(),
  image: z.string().trim().optional(),
  isActive: z.boolean().optional(),
});