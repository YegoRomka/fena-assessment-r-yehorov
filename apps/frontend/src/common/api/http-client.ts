import { CUSTOMER_EMAIL_HEADER } from '@orders/shared';
import createClient, { type Middleware } from 'openapi-fetch';

import { toApiError } from './api-error.ts';
import type { paths } from './schema.ts';

let getCustomerEmail: () => string | null = () => null;

export function setCustomerEmailSource(source: () => string | null): void {
  getCustomerEmail = source;
}

const customerEmailMiddleware: Middleware = {
  onRequest({ request }) {
    const email = getCustomerEmail();

    if (email && !request.headers.has(CUSTOMER_EMAIL_HEADER)) {
      request.headers.set(CUSTOMER_EMAIL_HEADER, email);
    }

    return request;
  },
};

const errorMiddleware: Middleware = {
  async onResponse({ response }) {
    if (response.ok) {
      return response;
    }

    const body: unknown = await response
      .clone()
      .json()
      .catch(() => null);

    throw toApiError(response.status, body);
  },
};

export const httpClient = createClient<paths>();

httpClient.use(customerEmailMiddleware, errorMiddleware);
