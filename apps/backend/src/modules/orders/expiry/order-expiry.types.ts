export interface ExpiredOrderRow {
  id: string;
  customer_id: string;
  number: string;
}

export interface OrderExpiryScope {
  orderId?: string;
  customerId?: string;
}
