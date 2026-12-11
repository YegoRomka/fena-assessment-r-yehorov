import { CUSTOMER_EMAIL_HEADER } from '@orders/shared';

export function toCustomerHeader(email: string) {
  return { [CUSTOMER_EMAIL_HEADER]: email };
}
