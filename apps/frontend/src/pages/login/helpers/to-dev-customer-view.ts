import type { Customer } from '#common/api/api-types.ts';

import type { DevCustomerView } from '../login.types.ts';

export function toDevCustomerView(customer: Customer): DevCustomerView {
  return {
    email: customer.email,
    name: customer.name,
    region: `${customer.deliveryCountry} · ${customer.orderCurrency}`,
  };
}
