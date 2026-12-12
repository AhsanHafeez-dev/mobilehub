export const CATEGORIES = [
  "SMARTPHONES",
  "CHARGERS_CABLES",
  "EARBUDS_AUDIO",
  "CASES_COVERS",
  "SMARTWATCHES",
  "ACCESSORIES",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  SMARTPHONES: "Smartphones",
  CHARGERS_CABLES: "Chargers & Cables",
  EARBUDS_AUDIO: "Earbuds & Audio",
  CASES_COVERS: "Cases & Covers",
  SMARTWATCHES: "Smartwatches",
  ACCESSORIES: "Accessories",
};

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  sortOrder?: number;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export const PAYMENT_METHODS = ["COD", "EASYPAISA", "BANK_TRANSFER"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  COD: "Cash on Delivery",
  EASYPAISA: "EasyPaisa",
  BANK_TRANSFER: "Bank Transfer",
};

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface ProductVariant {
  id: string;
  productId?: string;
  color: string | null;
  size: string | null;
  imageUrl: string | null;
  cloudinaryPublicId: string | null;
  inStock: boolean;
  price: number | null;
  sortOrder?: number;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  cloudinaryPublicId: string | null;
  inStock: boolean;
  discountPercent?: number | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  variants?: ProductVariant[];
}

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  imageUrl: string;
  price: number;
  quantity: number;
  variantId?: string | null;
  color?: string | null;
  size?: string | null;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  variantId?: string | null;
  color?: string | null;
  size?: string | null;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes: string | null;
  items: OrderItem[];
  totalAmount: number;
  paymentMethod: PaymentMethod;
  transactionId: string | null;
  paymentProofUrl: string | null;
  status: OrderStatus;
  syncedToSheet: boolean;
  createdAt: string | Date;
  updatedAt?: string | Date;
}
