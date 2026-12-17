/**
 * Domain types shared by the OrderHub web app and API.
 * All money values are integer kobo (₦1 = 100 kobo). Dates are ISO strings over the wire.
 */

export const ROLES = ['CUSTOMER', 'STAFF', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const ORDER_STATUSES = [
  'PENDING',
  'PAID',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ['PENDING', 'SUCCESS', 'FAILED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const DELIVERY_METHODS = ['DELIVERY', 'PICKUP'] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

export const DELIVERY_ZONES = ['LAGOS_MAINLAND', 'LAGOS_ISLAND', 'LEKKI_AJAH', 'IKORODU_EPE'] as const;
export type DeliveryZone = (typeof DELIVERY_ZONES)[number];

export const PRODUCT_SORTS = ['newest', 'price_asc', 'price_desc', 'name'] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export interface Category {
  id: string;
  name: string;
  slug: string;
  productCount?: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceKobo: number;
  stock: number;
  imageUrl: string | null;
  isActive: boolean;
  categoryId: string;
  category?: Category;
  createdAt: string;
  updatedAt: string;
}

/** A product as an admin would create it: the server assigns the rest. */
export type NewProduct = Omit<Product, 'id' | 'slug' | 'category' | 'createdAt' | 'updatedAt'>;

export interface CartItem {
  productId: string;
  name: string;
  priceKobo: number;
  imageUrl: string | null;
  qty: number;
  stock: number;
}

export interface OrderItem {
  id: string;
  productId: string;
  name: string;
  unitPriceKobo: number;
  qty: number;
  lineTotalKobo: number;
}

export interface Payment {
  id: string;
  reference: string;
  amountKobo: number;
  status: PaymentStatus;
  paidAt: string | null;
  createdAt: string;
}

export interface Order {
  id: string;
  reference: string;
  userId: string;
  status: OrderStatus;
  customerName: string;
  phone: string;
  email: string;
  address: string | null;
  deliveryMethod: DeliveryMethod;
  deliveryZone: DeliveryZone | null;
  notes: string | null;
  subtotalKobo: number;
  vatKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  items: OrderItem[];
  payments?: Payment[];
  createdAt: string;
  updatedAt: string;
}

/** A user as the API returns it. There is deliberately no password field. */
export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
  orderCount?: number;
}

export interface ApiResponse<T> {
  data: T;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

export interface ReportSummary {
  ordersToday: number;
  revenueWeekKobo: number;
  ordersToFulfil: number;
  lowStock: Array<Pick<Product, 'id' | 'name' | 'stock'>>;
}

export interface SalesPoint {
  date: string;
  orders: number;
  revenueKobo: number;
}

export interface PaymentInit {
  authorizationUrl: string;
  reference: string;
  mode: 'paystack' | 'mock';
}
