import { PATHS } from '#common/routing/paths.ts';
import { BasketIcon, OrdersIcon, ShopIcon } from '#ui/icons/icons.tsx';

export const TAB_BAR_ITEMS = [
  { id: 'shop', path: PATHS.shop, labelKey: 'navigation.shop', Icon: ShopIcon, end: true },
  { id: 'basket', path: PATHS.basket, labelKey: 'navigation.basket', Icon: BasketIcon, end: false },
  { id: 'orders', path: PATHS.orders, labelKey: 'navigation.orders', Icon: OrdersIcon, end: false },
] as const;
