import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { OrderDetails } from '#common/api/api-types.ts';
import { cancelOrder, getOrder, ordersQueryKeys, requestOrderStatement } from '#modules/orders/orders.api.ts';
import { cancelOrderPayment, createOrderPayment, createOrderRefund } from '#modules/payments/payments.api.ts';
import { productsQueryKeys } from '#modules/products/products.api.ts';

import { toOrderPollInterval } from './helpers/to-order-poll-interval.ts';

function requireEmail(email: string | null): string {
  if (!email) {
    throw new Error('A customer must be signed in to change an order');
  }

  return email;
}

function useOrderInvalidation(email: string | null, orderId: string) {
  const queryClient = useQueryClient();

  return {
    setOrder: (order: OrderDetails) => {
      queryClient.setQueryData(ordersQueryKeys.detail(email ?? '', orderId), order);
      void queryClient.invalidateQueries({ queryKey: ordersQueryKeys.lists() });
    },
    invalidateOrder: () => {
      void queryClient.invalidateQueries({ queryKey: ordersQueryKeys.detail(email ?? '', orderId) });
      void queryClient.invalidateQueries({ queryKey: ordersQueryKeys.lists() });
    },
    invalidateProducts: () => {
      void queryClient.invalidateQueries({ queryKey: productsQueryKeys.all });
    },
  };
}

export function useOrderData(email: string | null, orderId: string) {
  return useQuery({
    queryKey: ordersQueryKeys.detail(email ?? '', orderId),
    queryFn: email ? () => getOrder(email, orderId) : skipToken,
    refetchInterval: (query) => toOrderPollInterval(query.state.data, Date.now()),
  });
}

export function useCreatePaymentData(email: string | null, orderId: string) {
  const { invalidateOrder } = useOrderInvalidation(email, orderId);

  return useMutation({
    mutationFn: (provider: string) => createOrderPayment(requireEmail(email), orderId, { provider }),
    onSettled: invalidateOrder,
  });
}

export function useCancelPaymentData(email: string | null, orderId: string) {
  const { invalidateOrder } = useOrderInvalidation(email, orderId);

  return useMutation({
    mutationFn: (paymentId: string) => cancelOrderPayment(requireEmail(email), orderId, paymentId),
    onSettled: invalidateOrder,
  });
}

export function useCancelOrderData(email: string | null, orderId: string) {
  const { setOrder, invalidateOrder, invalidateProducts } = useOrderInvalidation(email, orderId);

  return useMutation({
    mutationFn: () => cancelOrder(requireEmail(email), orderId),
    onSuccess: (order) => {
      setOrder(order);
      invalidateProducts();
    },
    onError: invalidateOrder,
  });
}

export function useCreateRefundData(email: string | null, orderId: string) {
  const { invalidateOrder } = useOrderInvalidation(email, orderId);

  return useMutation({
    mutationFn: () => createOrderRefund(requireEmail(email), orderId),
    onSettled: invalidateOrder,
  });
}

export function useRequestStatementData(email: string | null, orderId: string) {
  return useMutation({
    mutationFn: () => requestOrderStatement(requireEmail(email), orderId),
  });
}
