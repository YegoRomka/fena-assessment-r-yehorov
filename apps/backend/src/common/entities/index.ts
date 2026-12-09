import { Coupon } from './coupon.entity.js';
import { Customer } from './customer.entity.js';
import { Message } from './message.entity.js';
import { OrderItem } from './order-item.entity.js';
import { Order } from './order.entity.js';
import { PaymentProviderEvent } from './payment-provider-event.entity.js';
import { Payment } from './payment.entity.js';
import { Product } from './product.entity.js';
import { Refund } from './refund.entity.js';
import { VatRate } from './vat-rate.entity.js';

export const ENTITIES = [
  Customer,
  Coupon,
  Product,
  Order,
  OrderItem,
  Payment,
  Refund,
  PaymentProviderEvent,
  Message,
  VatRate,
];
