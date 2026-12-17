import type {
  ApiResponse,
  Category,
  CreateProductInput,
  CreateStaffInput,
  LoginInput,
  Order,
  OrderStatus,
  Paginated,
  PaymentInit,
  PlaceOrderInput,
  Product,
  ProductSort,
  ReportSummary,
  Role,
  SalesPoint,
  SignupInput,
  UpdateProductInput,
  UpdateUserInput,
  User,
} from '@orderhub/shared';

/** All network code lives here. Components use the hooks in hooks/queries.ts. */
export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
  signal?: AbortSignal;
}

export async function request<T>(path: string, { method = 'GET', body, query, signal }: RequestOptions = {}): Promise<T> {
  const url = new URL(`${API_URL}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  }
  const isForm = body instanceof FormData;

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'include',
      signal,
      headers: body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ApiRequestError(0, 'NETWORK_ERROR', 'Cannot reach the OrderHub server. Check your connection and try again.');
  }

  if (res.status === 204) return undefined as T;
  const json = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string; details?: unknown } } | null;
  if (!res.ok) {
    throw new ApiRequestError(res.status, json?.error?.code ?? 'HTTP_ERROR', json?.error?.message ?? `Request failed (${res.status})`, json?.error?.details);
  }
  return json as T;
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  category?: string;
  q?: string;
  sort?: ProductSort;
  includeInactive?: boolean;
}

export interface OrderFilters {
  status?: OrderStatus;
  page?: number;
  limit?: number;
  q?: string;
}

export const api = {
  // Auth
  me: () => request<ApiResponse<User>>('/auth/me'),
  login: (input: LoginInput) => request<ApiResponse<User>>('/auth/login', { method: 'POST', body: input }),
  signup: (input: SignupInput) => request<ApiResponse<User>>('/auth/signup', { method: 'POST', body: input }),
  logout: () => request<void>('/auth/logout', { method: 'POST' }),

  // Catalogue
  getProducts: (filters: ProductFilters = {}, signal?: AbortSignal) =>
    request<Paginated<Product>>('/products', { query: { ...filters }, signal }),
  getProduct: (id: string, signal?: AbortSignal) => request<ApiResponse<Product>>(`/products/${encodeURIComponent(id)}`, { signal }),
  getCategories: () => request<ApiResponse<Category[]>>('/categories'),
  createProduct: (input: CreateProductInput) => request<ApiResponse<Product>>('/products', { method: 'POST', body: input }),
  updateProduct: (id: string, input: UpdateProductInput) =>
    request<ApiResponse<Product>>(`/products/${id}`, { method: 'PATCH', body: input }),
  deleteProduct: (id: string) => request<void>(`/products/${id}`, { method: 'DELETE' }),
  uploadProductImage: (id: string, file: File) => {
    const form = new FormData();
    form.append('image', file);
    return request<ApiResponse<Product>>(`/products/${id}/image`, { method: 'POST', body: form });
  },

  // Orders and payments
  placeOrder: (input: PlaceOrderInput) => request<ApiResponse<Order>>('/orders', { method: 'POST', body: input }),
  getOrders: (filters: OrderFilters = {}) => request<Paginated<Order>>('/orders', { query: { ...filters } }),
  getOrder: (id: string) => request<ApiResponse<Order>>(`/orders/${encodeURIComponent(id)}`),
  updateOrderStatus: (id: string, status: OrderStatus) =>
    request<ApiResponse<Order>>(`/orders/${id}/status`, { method: 'PATCH', body: { status } }),
  cancelOrder: (id: string) => request<ApiResponse<Order>>(`/orders/${id}/cancel`, { method: 'POST' }),
  payOrder: (id: string) => request<ApiResponse<PaymentInit>>(`/orders/${id}/pay`, { method: 'POST' }),
  verifyPayment: (reference: string) => request<ApiResponse<Order>>('/payments/verify', { method: 'POST', body: { reference } }),
  completeMockPayment: (reference: string, outcome: 'success' | 'failed') =>
    request<ApiResponse<Order>>('/payments/mock/complete', { method: 'POST', body: { reference, outcome } }),

  // Dashboard
  getSummary: () => request<ApiResponse<ReportSummary>>('/reports/summary'),
  getSales: () => request<ApiResponse<SalesPoint[]>>('/reports/sales'),
  getUsers: (filters: { role?: Role; q?: string; page?: number } = {}) => request<Paginated<User>>('/users', { query: filters }),
  createStaff: (input: CreateStaffInput) => request<ApiResponse<User>>('/users/staff', { method: 'POST', body: input }),
  updateUser: (id: string, input: UpdateUserInput) => request<ApiResponse<User>>(`/users/${id}`, { method: 'PATCH', body: input }),
};

export function errorMessage(err: unknown): string {
  if (err instanceof ApiRequestError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}
