import { z } from "zod";

export const updateSettingsSchema = z.object({
  storeName: z.string().trim().min(2).max(100).optional(),
  logo: z.string().trim().optional(),
  phone: z.string().trim().min(11).max(15).optional(),
  whatsapp: z.string().trim().min(11).max(15).optional(),
  email: z.string().trim().email().optional(),
  address: z.string().trim().max(300).optional(),
  insideDhakaDeliveryCharge: z.coerce.number().min(0).optional(),
  outsideDhakaDeliveryCharge: z.coerce.number().min(0).optional(),
  deliveryCharge: z.union([z.coerce.number().min(0), z.null()]).optional(),
  freeDeliveryThreshold: z.union([z.coerce.number().min(0), z.null()]).optional(),
  bkashNumber: z.string().trim().max(20).optional(),
  nagadNumber: z.string().trim().max(20).optional(),
  announcementText: z.string().trim().max(300).optional(),
});