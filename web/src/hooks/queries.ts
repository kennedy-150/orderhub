import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateProductInput, Order, OrderStatus, Paginated, PlaceOrderInput, UpdateProductInput } from '@orderhub/shared';
import { api, type OrderFilters, type ProductFilters } from '@/lib/api';

export const queryKeys = {
  products: (filters: ProductFilters) => ['products', filters] as const,
  product: (id: string) => ['product', id] as const,
  categories: ['categories'] as const,
  orders: (filters: OrderFilters) => ['orders', filters] as const,
  order: (id: string) => ['order', id] as const,
  summary: ['reports', 'summary'] as const,
  sales: ['reports', 'sales'] as const,
  users: (filters: object) => ['users', filters] as const,
};

/* Catalogue ----------------------------------------------------------- */

export function useProducts(filters: ProductFilters) {
  return useQuery({
    queryKey: queryKeys.products(filters),
    queryFn: ({ signal }) => api.getProducts(filters, signal),
    placeholderData: keepPreviousData,
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.product(id ?? ''),
    queryFn: ({ signal }) => api.getProduct(id!, signal).then((r) => r.data),
    enabled: Boolean(id),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api.getCategories().then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });
}

function useInvalidateCatalogue() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ['products'] });
    void qc.invalidateQueries({ queryKey: ['product'] });
    void qc.invalidateQueries({ queryKey: queryKeys.categories });
    void qc.invalidateQueries({ queryKey: ['reports'] });
  };
}

export function useCreateProduct() {
  const invalidate = useInvalidateCatalogue();
  return useMutation({ mutationFn: (input: CreateProductInput) => api.createProduct(input).then((r) => r.data), onSuccess: invalidate });
}

export function useUpdateProduct() {
  const invalidate = useInvalidateCatalogue();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateProductInput }) => api.updateProduct(id, input).then((r) => r.data),
    onSuccess: invalidate,
  });
}

export function useDeleteProduct() {
  const invalidate = useInvalidateCatalogue();
  return useMutation({ mutationFn: (id: string) => api.deleteProduct(id), onSuccess: invalidate });
}

export function useUploadProductImage() {
  const invalidate = useInvalidateCatalogue();
  return useMutation({ mutationFn: ({ id, file }: { id: string; file: File }) => api.uploadProductImage(id, file).then((r) => r.data), onSuccess: invalidate });
}

/* Orders -------------------------------------------------------------- */

export function useOrders(filters: OrderFilters = {}, options: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: queryKeys.orders(filters), queryFn: () => api.getOrders(filters), placeholderData: keepPreviousData, ...options });
}

/** Polls while an order is still moving, so customers see staff updates without refreshing. */
export function useOrder(id: string | undefined, pollMs: number | false = 15_000) {
  return useQuery({
    queryKey: queryKeys.order(id ?? ''),
    queryFn: () => api.getOrder(id!).then((r) => r.data),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'DELIVERED' || status === 'CANCELLED' ? false : pollMs;
    },
  });
}

export function usePlaceOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PlaceOrderInput) => api.placeOrder(input).then((r) => r.data),
    onSuccess: (order) => {
      qc.setQueryData(queryKeys.order(order.id), order);
      void qc.invalidateQueries({ queryKey: ['orders'] });
      void qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

/** Optimistic: the new status shows immediately and rolls back if the API refuses. */
export function useUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) => api.updateOrderStatus(id, status).then((r) => r.data),
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: ['orders'] });
      const previous = qc.getQueriesData<Paginated<Order>>({ queryKey: ['orders'] });
      qc.setQueriesData<Paginated<Order>>({ queryKey: ['orders'] }, (old) =>
        old ? { ...old, data: old.data.map((o) => (o.id === id ? { ...o, status } : o)) } : old,
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      context?.previous.forEach(([key, data]) => qc.setQueryData(key, data));
    },
    onSettled: (_data, _err, { id }) => {
      void qc.invalidateQueries({ queryKey: ['orders'] });
      void qc.invalidateQueries({ queryKey: queryKeys.order(id) });
      void qc.invalidateQueries({ queryKey: ['reports'] });
      void qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.cancelOrder(id).then((r) => r.data),
    onSuccess: (order) => {
      qc.setQueryData(queryKeys.order(order.id), order);
      void qc.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function usePayOrder() {
  return useMutation({ mutationFn: (orderId: string) => api.payOrder(orderId).then((r) => r.data) });
}

/* Dashboard ----------------------------------------------------------- */

export function useSummary() {
  return useQuery({ queryKey: queryKeys.summary, queryFn: () => api.getSummary().then((r) => r.data), refetchInterval: 60_000 });
}

export function useSales() {
  return useQuery({ queryKey: queryKeys.sales, queryFn: () => api.getSales().then((r) => r.data) });
}
