import { z } from "zod";
import { CATEGORIES, ORDER_STATUSES, PAYMENT_METHODS } from "@/types";
import { PHONE_PATTERN } from "@/lib/constants";

const nullableText = (max: number) =>
  z.preprocess(
    (value) => {
      if (value === undefined || value === null) return null;
      if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed === "" ? null : trimmed;
      }
      return value;
    },
    z.string().max(max).nullable(),
  );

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
      variantId: z.string().trim().min(1).optional().nullable(),
    }),
  )
  .min(1, "Your cart is empty")
  .max(50);

export const productVariantSchema = z
  .object({
    id: z.string().trim().min(1).optional(),
    color: nullableText(50),
    size: nullableText(50),
    imageUrl: nullableText(500),
    cloudinaryPublicId: nullableText(255),
    inStock: z.boolean().optional().default(true),
    price: z.number().positive().max(100_000_000).nullable().optional(),
    sortOrder: z.number().int().min(0).max(10_000).optional(),
  })
  .refine(
    (value) =>
      Boolean(value.color || value.size || value.imageUrl || value.cloudinaryPublicId || value.price !== null && value.price !== undefined),
    { message: "Add a color, size, image, or price for the variant." },
  );

export const productSchema = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().min(5).max(2000),
  price: z.number().positive().max(100_000_000),
  category: z.string().trim().min(1).max(80),
  imageUrl: z.string().trim().min(1),
  cloudinaryPublicId: z.string().trim().nullable().optional(),
  inStock: z.boolean(),
  discountPercent: z.number().int().min(0).max(95).nullable().optional(),
  variants: z.array(productVariantSchema).max(60).optional().default([]),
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
export type ProductVariantInput = z.infer<typeof productVariantSchema>;


export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export const categoryDeleteSchema = z.object({
  mode: z.enum(["MOVE_TO_CATEGORY", "DELETE_PRODUCTS"]).optional().default("MOVE_TO_CATEGORY"),
  moveToCategorySlug: z.string().trim().min(1).max(120).optional().nullable(),
});
