import { z } from "zod";

export const createWholesaleSchema = z.object({
  name: z
    .string({ required_error: "Name is required" })
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80),
  businessName: z.string().trim().max(120).optional().default(""),
  phone: z
    .string({ required_error: "Phone number is required" })
    .trim()
    .min(11, "Valid 11-digit mobile number is required")
    .max(15),
  email: z.string().trim().email("Invalid email address").optional().or(z.literal("")),
  district: z
    .string({ required_error: "District is required" })
    .trim()
    .min(2),
  estimatedQuantity: z.coerce
    .number({ required_error: "Estimated quantity is required" })
    .int()
    .min(5, "Minimum wholesale quantity is 5 pieces"),
  message: z
    .string({ required_error: "Message is required" })
    .trim()
    .min(10, "Please provide more details (at least 10 characters)")
    .max(1000),
});

export const updateWholesaleStatusSchema = z.object({
  status: z.enum(["Pending", "Contacted", "Approved", "Rejected"], {
    errorMap: () => ({ message: "Invalid wholesale inquiry status" }),
  }),
  adminNote: z.string().trim().max(500).optional(),
});