import type {
  ChangeOrderCouponBody,
  CreateOrderBody,
  FailedOrderMessage,
  OrderDetails,
  OrderStatusCount,
  OrderSummary,
  PreviewOrderBody,
} from '#common/api/api-types.ts';
import { httpClient } from '#common/api/http-client.ts';
import { requireData } from '#common/api/require-data.ts';
import { toCustomerHeader } from '#common/api/to-customer-header.ts';

export const ordersQueryKeys = {
  all: ['orders'] as const,
  lists: () => [...ordersQueryKeys.all, 'list'] as const,
  list: (email: string) => [...ordersQueryKeys.lists(), email] as const,
  unpaidCount: (email: string) => [...ordersQueryKeys.lists(), 'unpaid-count', email] as const,
  statusCounts: (email: string) => [...ordersQueryKeys.lists(), 'status-counts', email] as const,
  details: () => [...ordersQueryKeys.all, 'detail'] as const,
  detail: (email: string, orderId: string) => [...ordersQueryKeys.details(), email, orderId] as const,
  failedMessages: (email: string, orderId: string) =>
    [...ordersQueryKeys.detail(email, orderId), 'failed-messages'] as const,
  previews: () => [...ordersQueryKeys.all, 'preview'] as const,
  preview: (email: string, body: PreviewOrderBody) => [...ordersQueryKeys.previews(), email, body] as const,
};

export async function previewOrder(email: string, body: PreviewOrderBody) {
  return requireData(
    await httpClient.POST('/api/orders/preview', { params: { header: toCustomerHeader(email) }, body }),
  );
}

export async function createOrder(email: string, body: CreateOrderBody): Promise<OrderDetails> {
  return requireData(
    await httpClient.POST('/api/orders/create', { params: { header: toCustomerHeader(email) }, body }),
  );
}

export async function getOrderList(email: string): Promise<OrderSummary[]> {
  return requireData(await httpClient.GET('/api/orders', { params: { header: toCustomerHeader(email) } }));
}

export async function getOrderStatusCounts(email: string): Promise<OrderStatusCount[]> {
  return requireData(
    await httpClient.GET('/api/orders/status-counts', { params: { header: toCustomerHeader(email) } }),
  );
}

export async function getUnpaidOrderCount(email: string) {
  return requireData(await httpClient.GET('/api/orders/unpaid-count', { params: { header: toCustomerHeader(email) } }));
}

export async function getOrder(email: string, orderId: string): Promise<OrderDetails> {
  return requireData(
    await httpClient.GET('/api/orders/{orderId}', {
      params: { header: toCustomerHeader(email), path: { orderId } },
    }),
  );
}

export async function changeOrderCoupon(
  email: string,
  orderId: string,
  body: ChangeOrderCouponBody,
): Promise<OrderDetails> {
  return requireData(
    await httpClient.PUT('/api/orders/{orderId}/coupon', {
      params: { header: toCustomerHeader(email), path: { orderId } },
      body,
    }),
  );
}

export async function cancelOrder(email: string, orderId: string): Promise<OrderDetails> {
  return requireData(
    await httpClient.POST('/api/orders/{orderId}/cancel', {
      params: { header: toCustomerHeader(email), path: { orderId } },
    }),
  );
}

export async function requestOrderStatement(email: string, orderId: string) {
  await httpClient.POST('/api/orders/{orderId}/statement', {
    params: { header: toCustomerHeader(email), path: { orderId } },
  });
}

export async function getFailedOrderMessages(email: string, orderId: string): Promise<FailedOrderMessage[]> {
  return requireData(
    await httpClient.GET('/api/orders/{orderId}/failed-messages', {
      params: { header: toCustomerHeader(email), path: { orderId } },
    }),
  );
}

export async function resendFailedOrderMessages(email: string, orderId: string) {
  await httpClient.POST('/api/orders/{orderId}/failed-messages/resend', {
    params: { header: toCustomerHeader(email), path: { orderId } },
  });
}
