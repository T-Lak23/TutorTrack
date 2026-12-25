import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 letters"),
  tuitionName: z.string().trim().min(2, "Tuition name must be at least 2 letters"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const emailSchema = z.object({
  email: z.string().email("Enter a valid email"),
});

export const tokenSchema = z.object({
  token: z.string().min(10, "Link is not valid"),
});

export const setPasswordSchema = z.object({
  token: z.string().min(10, "Link is not valid"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
