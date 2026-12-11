import { CreateCustomersTables1796832621000 } from './179683262100-create-customers-tables.js';
import { CreateProductsTable1796832621001 } from './179683262101-create-products-table.js';
import { CreateOrdersTables1796832621002 } from './179683262102-create-orders-tables.js';
import { InsertOrderStatusTable1796832621003 } from './179683262103-insert-order-status-table.js';
import { CreatePaymentsTables1796832621004 } from './179683262104-create-payments-tables.js';
import { InsertPaymentStatusTable1796832621005 } from './179683262105-insert-payment-status-table.js';
import { InsertRefundStatusTable1796832621006 } from './179683262106-insert-refund-status-table.js';
import { CreateMessagesTables1796832621007 } from './179683262107-create-messages-tables.js';
import { InsertMessageStatusTable1796832621008 } from './179683262108-insert-message-status-table.js';
import { CreateVatRatesTable1796832621009 } from './179683262109-create-vat-rates-table.js';
import { InsertVatRatesTable1796832621010 } from './179683262110-insert-vat-rates-table.js';
import { DeletePaymentsOneSucceededIndex1796841180000 } from './179684118000-delete-payments-one-succeeded-index.js';
import { UpdateUuidDefaults1796897929000 } from './179689792900-update-uuid-defaults.js';
import { UpdateRefundsTable1796913256000 } from './179691325600-update-refunds-table.js';
import { UpdatePaymentsTable1796913861000 } from './179691386100-update-payments-table.js';
import { UpdateRefundsDueIndex1796913861001 } from './179691386101-update-refunds-due-index.js';
import { UpdateOrdersTables1796916376000 } from './179691637600-update-orders-tables.js';
import { CreatePgTrgmExtension1796919129000 } from './179691912900-create-pg-trgm-extension.js';
import { CreateProductsNameSearchIndex1796919129001 } from './179691912901-create-products-name-search-index.js';
import { UpdateOrdersNumber1796947922000 } from './179694792200-update-orders-number.js';
import { UpdateMessagesTable1796992361000 } from './179699236100-update-messages-table.js';
import { UpdateCouponsTable1796995697000 } from './179699569700-update-coupons-table.js';
import { UpdateOrdersCouponCode1796995697001 } from './179699569701-update-orders-coupon-code.js';

export const MIGRATIONS = [
  CreateCustomersTables1796832621000,
  CreateProductsTable1796832621001,
  CreateOrdersTables1796832621002,
  InsertOrderStatusTable1796832621003,
  CreatePaymentsTables1796832621004,
  InsertPaymentStatusTable1796832621005,
  InsertRefundStatusTable1796832621006,
  CreateMessagesTables1796832621007,
  InsertMessageStatusTable1796832621008,
  CreateVatRatesTable1796832621009,
  InsertVatRatesTable1796832621010,
  DeletePaymentsOneSucceededIndex1796841180000,
  UpdateUuidDefaults1796897929000,
  UpdateRefundsTable1796913256000,
  UpdatePaymentsTable1796913861000,
  UpdateRefundsDueIndex1796913861001,
  UpdateOrdersTables1796916376000,
  CreatePgTrgmExtension1796919129000,
  CreateProductsNameSearchIndex1796919129001,
  UpdateOrdersNumber1796947922000,
  UpdateMessagesTable1796992361000,
  UpdateCouponsTable1796995697000,
  UpdateOrdersCouponCode1796995697001,
];
