import { z } from "zod";

export const createOrderSchema = z.object({
  customerName: z
    .string({ required_error: "Customer name is required" })
    .trim()
    .min(2, "Customer name is too short")
    .max(80),
  phone: z
    .string({ required_error: "Mobile number is required" })
    .trim()
    .min(11, "Valid Bangladesh mobile number is required")
    .max(15),
  deliveryAddress: z
    .string({ required_error: "Delivery address is required" })
    .trim()
    .min(5, "Please provide a detailed delivery address")
    .max(300),
  district: z
    .string({ required_error: "District is required" })
    .trim()
    .min(2),
  upazila: z
    .string({ required_error: "Upazila/Thana is required" })
    .trim()
    .min(2),
  paymentMethod: z.enum(["COD", "bKash", "Nagad"], {
    errorMap: () => ({ message: "Payment method must be COD, bKash, or Nagad" }),
  }),
  customerNote: z.string().trim().max(300).optional().default(""),
});

export const updateOrderStatusSchema = z.object({
  orderStatus: z.enum(
    [
      "Pending",
      "Confirmed",
      "Processing",
      "Shipped",
      "Out for Delivery",
      "Delivered",
      "Cancelled",
    ],
    {
      errorMap: () => ({ message: "Invalid order status" }),
    }
  ),
});