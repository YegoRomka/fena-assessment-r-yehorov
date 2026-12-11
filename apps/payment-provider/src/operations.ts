import { behaviour, config } from './config.ts';
import { HttpError, requirePositiveInteger, requireString, type Body } from './http.ts';
import {
  findByIdempotencyKey,
  newId,
  paymentJson,
  payments,
  refundJson,
  refunds,
  rememberIdempotencyKey,
  type Payment,
  type Refund,
} from './store.ts';
import { emit } from './webhooks.ts';

export type CheckoutAction = 'succeed' | 'fail' | 'cancel';

export function getPayment(id: string): Payment {
  const payment = payments.get(id);
  if (!payment) {
    throw new HttpError(404, 'resource_missing', `No such payment: ${id}`);
  }

  return payment;
}

export function getRefund(id: string): Refund {
  const refund = refunds.get(id);
  if (!refund) {
    throw new HttpError(404, 'resource_missing', `No such refund: ${id}`);
  }

  return refund;
}

export function createPayment(body: Body, idempotencyKey: string): Payment {
  const existingId = findByIdempotencyKey('payment', idempotencyKey);
  if (existingId) {
    return getPayment(existingId);
  }

  const returnUrl = requireString(body, 'return_url');
  if (!URL.canParse(returnUrl)) {
    throw new HttpError(400, 'invalid_request', 'return_url must be an absolute URL');
  }

  const payment: Payment = {
    id: newId('pay'),
    amountMinor: requirePositiveInteger(body, 'amount_minor'),
    currency: requireString(body, 'currency').toUpperCase(),
    merchantReference: requireString(body, 'merchant_reference'),
    returnUrl,
    status: 'pending',
    failureReason: null,
    createdAt: new Date(),
  };

  payments.set(payment.id, payment);
  rememberIdempotencyKey('payment', idempotencyKey, payment.id);

  return payment;
}

export function cancelPayment(id: string): Payment {
  const payment = getPayment(id);
  if (behaviour.cancelFails) {
    throw new HttpError(503, 'provider_unavailable', 'Cancel is temporarily unavailable');
  }

  if (payment.status === 'canceled') {
    return payment;
  }

  if (payment.status !== 'pending') {
    throw new HttpError(409, 'payment_not_cancelable', `Payment is already ${payment.status}`);
  }

  settle(payment, 'canceled', null);

  return payment;
}

export function completeCheckout(id: string, action: CheckoutAction): Payment {
  const payment = getPayment(id);
  if (payment.status !== 'pending') {
    return payment;
  }

  if (action === 'succeed') {
    if (behaviour.chargeDifferentAmount) {
      payment.amountMinor += 1;
    }

    settle(payment, 'succeeded', null);
  } else if (action === 'fail') {
    settle(payment, 'failed', 'card_declined');
  } else {
    settle(payment, 'canceled', null);
  }

  return payment;
}

export function createRefund(body: Body, idempotencyKey: string): Refund {
  const existingId = findByIdempotencyKey('refund', idempotencyKey);
  if (existingId) {
    return getRefund(existingId);
  }

  const payment = getPayment(requireString(body, 'payment_id'));
  if (payment.status !== 'succeeded') {
    throw new HttpError(409, 'payment_not_refundable', `Payment is ${payment.status}`);
  }

  const active = [...refunds.values()].some((refund) => refund.paymentId === payment.id && refund.status !== 'failed');
  if (active) {
    throw new HttpError(409, 'refund_exists', 'Payment already has a pending or succeeded refund');
  }

  const refund: Refund = {
    id: newId('re'),
    paymentId: payment.id,
    amountMinor: payment.amountMinor,
    currency: payment.currency,
    merchantReference: requireString(body, 'merchant_reference'),
    status: 'pending',
    failureReason: null,
    createdAt: new Date(),
  };

  refunds.set(refund.id, refund);
  rememberIdempotencyKey('refund', idempotencyKey, refund.id);
  setTimeout(() => completeRefund(refund), config.refundDelayMs);

  return refund;
}

function completeRefund(refund: Refund): void {
  if (behaviour.refundOutcome === 'succeed') {
    refund.status = 'succeeded';
    emit('refund.succeeded', refundJson(refund));

    return;
  }

  refund.status = 'failed';
  refund.failureReason = 'refund_declined';
  emit('refund.failed', refundJson(refund));
}

function settle(payment: Payment, status: 'succeeded' | 'failed' | 'canceled', failureReason: string | null): void {
  payment.status = status;
  payment.failureReason = failureReason;
  emit(`payment.${status}`, paymentJson(payment));
}
