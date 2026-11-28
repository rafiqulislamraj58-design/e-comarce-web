
import { z } from "zod";

// ==========================================
// Common Validation Rules
// ==========================================

const emailSchema = z
  .string()
  .trim()
  .email("Invalid email address")
  .toLowerCase();

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(100, "Password cannot exceed 100 characters");

// ==========================================
// REGISTER VALIDATION
// ==========================================

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(50, "Name cannot exceed 50 characters"),

    email: emailSchema,

    password: passwordSchema,

    confirmPassword: z
      .string()
      .min(1, "Confirm password is required"),
  })
  .strict()
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  );

// ==========================================
// LOGIN VALIDATION
// ==========================================

export const loginSchema = z
  .object({
    email: emailSchema,

    password: z
      .string()
      .min(1, "Password is required")
      .max(100, "Password is too long"),
  })
  .strict();

// ==========================================
// CHANGE PASSWORD VALIDATION
// ==========================================

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required")
      .max(100, "Current password is too long"),

    newPassword: passwordSchema,

    confirmNewPassword: z
      .string()
      .min(1, "Confirm new password is required"),
  })
  .strict()
  .refine(
    (data) => data.newPassword === data.confirmNewPassword,
    {
      message: "New passwords do not match",
      path: ["confirmNewPassword"],
    }
  )
  .refine(
    (data) => data.currentPassword !== data.newPassword,
    {
      message: "New password must be different from current password",
      path: ["newPassword"],
    }
  );
