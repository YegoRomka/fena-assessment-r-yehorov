import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { OrderDetails } from '#common/api/api-types.ts';
import { couponsQueryKeys, getAvailableCouponList } from '#modules/coupons/coupons.api.ts';
import {
  cancelOrder,
  changeOrderCoupon,
  getFailedOrderMessages,
  getOrder,
  ordersQueryKeys,
  requestOrderStatement,
  resendFailedOrderMessages,
} from '#modules/orders/orders.api.ts';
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
    invalidateCoupons: () => {
      void queryClient.invalidateQueries({ queryKey: couponsQueryKeys.all });
    },
    invalidateProducts: () => {
      void queryClient.invalidateQueries({ queryKey: productsQueryKeys.all });
    },
  };
}

export function useOrderData(email: string | null, orderId: string) {
  const queryClient = useQueryClient();
  const queryKey = ordersQueryKeys.detail(email ?? '', orderId);

  const fetchOrder = async (customerEmail: string) => {
    const cachedOrder = queryClient.getQueryData<OrderDetails>(queryKey);
    const order = await getOrder(customerEmail, orderId);

    if (cachedOrder && cachedOrder.status !== order.status) {
      void queryClient.invalidateQueries({ queryKey: ordersQueryKeys.lists() });
    }

    return order;
  };

  return useQuery({
    queryKey,
    queryFn: email ? () => fetchOrder(email) : skipToken,
    refetchInterval: (query) => toOrderPollInterval(query.state.data, Date.now()),
  });
}

export function useAvailableCouponListData(email: string | null, isEnabled: boolean) {
  return useQuery({
    queryKey: couponsQueryKeys.availableList(email ?? ''),
    queryFn: email && isEnabled ? () => getAvailableCouponList(email) : skipToken,
  });
}

export function useChangeCouponData(email: string | null, orderId: string) {
  const { setOrder, invalidateOrder, invalidateCoupons } = useOrderInvalidation(email, orderId);

  return useMutation({
    mutationFn: (couponCode: string | null) => changeOrderCoupon(requireEmail(email), orderId, { couponCode }),
    onSuccess: setOrder,
    onError: invalidateOrder,
    onSettled: invalidateCoupons,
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

export function useFailedOrderMessagesData(email: string | null, orderId: string) {
  return useQuery({
    queryKey: ordersQueryKeys.failedMessages(email ?? '', orderId),
    queryFn: email ? () => getFailedOrderMessages(email, orderId) : skipToken,
  });
}

export function useResendFailedMessagesData(email: string | null, orderId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => resendFailedOrderMessages(requireEmail(email), orderId),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ordersQueryKeys.failedMessages(email ?? '', orderId) });
    },
  });
}
