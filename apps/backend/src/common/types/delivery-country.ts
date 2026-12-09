import type { DELIVERY_COUNTRIES } from '#common/constants/delivery-countries.js';

export type DeliveryCountry = (typeof DELIVERY_COUNTRIES)[number];
