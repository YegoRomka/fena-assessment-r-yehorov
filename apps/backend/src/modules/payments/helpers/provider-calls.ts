import { HttpStatus } from '@nestjs/common';
import { ErrorCode } from '@orders/shared';

import type { Payment } from '#common/entities/payment.entity.js';
import { DomainError } from '#common/errors/domain-error.js';
import { getApiConfig } from '#config/api.js';
import {
  PaymentProviderRejectedError,
  PaymentProviderUnavailableError,
} from '#modules/payments/providers/payment-provider.errors.js';
import type {
  CreatePaymentInput,
  PaymentProvider,
  ProviderPayment,
} from '#modules/payments/providers/payment-provider.js';

export async function translateProviderErrors<T>(payment: Payment, call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (error instanceof PaymentProviderUnavailableError) {
      throw new DomainError(
        ErrorCode.PaymentProviderUnavailable,
        `Payment provider ${payment.provider} is unavailable; try again`,
        { paymentId: payment.id },
      );
    }

    throw error;
  }
}

export function toCreatePaymentInput(payment: Payment): CreatePaymentInput {
  return {
    paymentId: payment.id,
    amountMinor: payment.amountMinor,
    currency: payment.currency,
    returnUrl: `${getApiConfig().frontendUrl}/orders/${payment.orderId}`,
  };
}

export async function getOrCreateProviderPaymentId(provider: PaymentProvider, payment: Payment): Promise<string> {
  if (payment.providerPaymentId) {
    return payment.providerPaymentId;
  }

  const providerPayment = await provider.createPayment(toCreatePaymentInput(payment));

  return providerPayment.id;
}

export async function cancelPaymentAtProvider(
  provider: PaymentProvider,
  providerPaymentId: string,
): Promise<ProviderPayment> {
  try {
    return await provider.cancelPayment(providerPaymentId);
  } catch (error) {
    if (error instanceof PaymentProviderRejectedError && error.status === HttpStatus.CONFLICT) {
      return provider.getPayment(providerPaymentId);
    }

    throw error;
  }
}
