import { CUSTOMER_EMAIL_HEADER, type ErrorCode, type ErrorResponse } from '@orders/shared';

import type {
  OrderDetails,
  OrderPreview,
  OrderStatusCount,
  OrderSummary,
  UnpaidOrderCount,
} from '#modules/orders/orders.dto.js';
import type { PaymentCheckout } from '#modules/payments/payments.dto.js';
import type { OrderRefund } from '#modules/payments/refunds/refunds.dto.js';

import { JSON_CONTENT_TYPE } from './fake-payment-provider.constants.js';

export async function sendApiRequest(
  baseUrl: string,
  customerEmail: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<Response> {
  return fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'content-type': JSON_CONTENT_TYPE, [CUSTOMER_EMAIL_HEADER]: customerEmail },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export async function readErrorCode(response: Response): Promise<ErrorCode> {
  return ((await response.json()) as ErrorResponse).code;
}

async function readSuccessBody<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(`${response.url} answered ${response.status}: ${await response.text()}`);
  }

  return (await response.json()) as T;
}

export function sendOrderCreate(baseUrl: string, customerEmail: string, body: unknown): Promise<Response> {
  return sendApiRequest(baseUrl, customerEmail, 'POST', '/orders/create', body);
}

export function requestOrderCreate(
  baseUrl: string,
  customerEmail: string,
  items: { productId: string; quantity: number }[],
  couponCode?: string,
): Promise<Response> {
  return sendOrderCreate(baseUrl, customerEmail, { items, couponCode });
}

export async function createOrder(
  baseUrl: string,
  customerEmail: string,
  items: { productId: string; quantity: number }[],
  couponCode?: string,
): Promise<OrderDetails> {
  return readSuccessBody<OrderDetails>(await requestOrderCreate(baseUrl, customerEmail, items, couponCode));
}

export function requestOrderPreview(
  baseUrl: string,
  customerEmail: string,
  items: { productId: string; quantity: number }[],
  couponCode?: string,
): Promise<Response> {
  return sendApiRequest(baseUrl, customerEmail, 'POST', '/orders/preview', { items, couponCode });
}

export async function previewOrder(
  baseUrl: string,
  customerEmail: string,
  items: { productId: string; quantity: number }[],
  couponCode?: string,
): Promise<OrderPreview> {
  return readSuccessBody<OrderPreview>(await requestOrderPreview(baseUrl, customerEmail, items, couponCode));
}

export async function getOrder(baseUrl: string, customerEmail: string, orderId: string): Promise<OrderDetails> {
  const response = await sendApiRequest(baseUrl, customerEmail, 'GET', `/orders/${orderId}`);

  return readSuccessBody<OrderDetails>(response);
}

export async function cancelOrder(baseUrl: string, customerEmail: string, orderId: string): Promise<OrderDetails> {
  return readSuccessBody<OrderDetails>(await requestOrderCancel(baseUrl, customerEmail, orderId));
}

export async function listOrders(baseUrl: string, customerEmail: string): Promise<OrderSummary[]> {
  return readSuccessBody<OrderSummary[]>(await sendApiRequest(baseUrl, customerEmail, 'GET', '/orders'));
}

export async function getOrderStatusCounts(baseUrl: string, customerEmail: string): Promise<OrderStatusCount[]> {
  return readSuccessBody<OrderStatusCount[]>(
    await sendApiRequest(baseUrl, customerEmail, 'GET', '/orders/status-counts'),
  );
}

export async function getUnpaidOrderCount(baseUrl: string, customerEmail: string): Promise<UnpaidOrderCount> {
  return readSuccessBody<UnpaidOrderCount>(await sendApiRequest(baseUrl, customerEmail, 'GET', '/orders/unpaid-count'));
}

export function requestOrderCancel(baseUrl: string, customerEmail: string, orderId: string): Promise<Response> {
  return sendApiRequest(baseUrl, customerEmail, 'POST', `/orders/${orderId}/cancel`);
}

export function requestCouponChange(
  baseUrl: string,
  customerEmail: string,
  orderId: string,
  couponCode: string | null,
): Promise<Response> {
  return sendApiRequest(baseUrl, customerEmail, 'PUT', `/orders/${orderId}/coupon`, { couponCode });
}

export function requestPayment(
  baseUrl: string,
  customerEmail: string,
  orderId: string,
  provider: string,
): Promise<Response> {
  return sendApiRequest(baseUrl, customerEmail, 'POST', `/orders/${orderId}/payments/create`, { provider });
}

export function requestPaymentCancel(
  baseUrl: string,
  customerEmail: string,
  orderId: string,
  paymentId: string,
): Promise<Response> {
  return sendApiRequest(baseUrl, customerEmail, 'POST', `/orders/${orderId}/payments/${paymentId}/cancel`);
}

export async function startPayment(
  baseUrl: string,
  customerEmail: string,
  orderId: string,
  provider: string,
): Promise<PaymentCheckout> {
  return readSuccessBody<PaymentCheckout>(await requestPayment(baseUrl, customerEmail, orderId, provider));
}

export function requestRefund(baseUrl: string, customerEmail: string, orderId: string): Promise<Response> {
  return sendApiRequest(baseUrl, customerEmail, 'POST', `/orders/${orderId}/refunds/create`);
}

export async function createRefund(baseUrl: string, customerEmail: string, orderId: string): Promise<OrderRefund> {
  return readSuccessBody<OrderRefund>(await requestRefund(baseUrl, customerEmail, orderId));
}
