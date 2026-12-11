import type { CreateOrderPaymentBody, OrderRefund, PaymentCheckout, PaymentView } from '#common/api/api-types.ts';
import { httpClient } from '#common/api/http-client.ts';
import { requireData } from '#common/api/require-data.ts';
import { toCustomerHeader } from '#common/api/to-customer-header.ts';

export async function createOrderPayment(
  email: string,
  orderId: string,
  body: CreateOrderPaymentBody,
): Promise<PaymentCheckout> {
  return requireData(
    await httpClient.POST('/api/orders/{orderId}/payments/create', {
      params: { header: toCustomerHeader(email), path: { orderId } },
      body,
    }),
  );
}

export async function cancelOrderPayment(email: string, orderId: string, paymentId: string): Promise<PaymentView> {
  return requireData(
    await httpClient.POST('/api/orders/{orderId}/payments/{paymentId}/cancel', {
      params: { header: toCustomerHeader(email), path: { orderId, paymentId } },
    }),
  );
}

export async function createOrderRefund(email: string, orderId: string): Promise<OrderRefund> {
  return requireData(
    await httpClient.POST('/api/orders/{orderId}/refunds/create', {
      params: { header: toCustomerHeader(email), path: { orderId } },
    }),
  );
}
