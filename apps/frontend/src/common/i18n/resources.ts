import type { ErrorCode } from '@orders/shared';

import enCommon from './locales/en/common.json';
import enErrors from './locales/en/errors.json';
import enPaymentProviders from './locales/en/payment-providers.json';

const enErrorMessages: Record<ErrorCode, string> = enErrors;

export const DEFAULT_NAMESPACE = 'common';

export const RESOURCES = {
  en: {
    common: enCommon,
    errors: enErrorMessages,
    'payment-providers': enPaymentProviders,
  },
} as const;
