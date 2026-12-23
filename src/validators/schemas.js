import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().email().max(254),
  password: z.string().min(8).max(100)
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

export const productSchema = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().max(2000).optional(),
  pricePaise: z.number().int().nonnegative(),
  stock: z.number().int().nonnegative(),
  category: z.string().regex(/^[a-f\\d]{24}$/i)
});

export const cartItemSchema = z.object({
  productId: z.string().regex(/^[a-f\\d]{24}$/i),
  quantity: z.number().int().min(1).max(100)
});
