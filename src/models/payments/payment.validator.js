import { z } from "zod";

export const submitPaymentSchema = z.object({
  orderId: z.string({ required_error: "Order ID is required" }).trim().min(1),
  method: z.enum(["bKash", "Nagad"], {
    errorMap: () => ({ message: "Payment method must be bKash or Nagad" }),
  }),
  senderNumber: z
    .string({ required_error: "Sender mobile number is required" })
    .trim()
    .min(11, "Valid 11-digit mobile number is required")
    .max(15),
  transactionId: z
    .string({ required_error: "Transaction ID is required" })
    .trim()
    .min(4, "Transaction ID is too short")
    .max(50),
  amount: z.coerce.number({ required_error: "Amount is required" }).min(1),
});