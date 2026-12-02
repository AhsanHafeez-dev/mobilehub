import { z } from "zod";
import { CATEGORIES, ORDER_STATUSES, PAYMENT_METHODS } from "@/types";
import { PHONE_PATTERN } from "@/lib/constants";

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required").max(100),
  phone: z
    .string()
    .trim()
    .regex(PHONE_PATTERN, "Use a valid Pakistani number, e.g. 0301-2345678"),
  city: z.string().trim().min(2, "City is required").max(80),
  address: z.string().trim().min(10, "Please enter a complete delivery address").max(300),
  notes: z.string().trim().max(500).optional().nullable(),
  paymentMethod: z.enum(PAYMENT_METHODS),
  transactionId: z.string().trim().max(100).optional().nullable(),
  paymentProofUrl: z.string().trim().max(500).optional().nullable(),
});

export const checkoutItemsSchema = z
  .array(
    z.object({
      productId: z.string().min(1),
      quantity: z.number().int().positive().max(99),
    }),
  )
  .min(1, "Your cart is empty")
  .max(50);

export const productSchema = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().min(5).max(2000),
  price: z.number().positive().max(100_000_000),
  category: z.enum(CATEGORIES),
  imageUrl: z.string().trim().min(1),
  cloudinaryPublicId: z.string().trim().nullable().optional(),
  inStock: z.boolean(),
});

export const productUpdateSchema = productSchema.partial();

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
