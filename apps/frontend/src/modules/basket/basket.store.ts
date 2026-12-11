import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { useCustomerSessionStore } from '#modules/customers/customers.store.ts';

import { toItemQuantity } from './helpers/to-item-quantity.ts';

export interface BasketProduct {
  productId: string;
  name: string;
}

export interface BasketItem extends BasketProduct {
  quantity: number;
}

interface BasketState {
  itemsByCustomer: Record<string, BasketItem[]>;
  couponByCustomer: Record<string, string>;
  addItem: (email: string, product: BasketProduct, quantity: number) => void;
  setQuantity: (email: string, productId: string, quantity: number) => void;
  removeItem: (email: string, productId: string) => void;
  setCoupon: (email: string, couponCode: string | null) => void;
  clearItems: (email: string) => void;
}

const NO_ITEMS: BasketItem[] = [];

function omitCustomer<T>(byCustomer: Record<string, T>, email: string): Record<string, T> {
  return Object.fromEntries(Object.entries(byCustomer).filter(([key]) => key !== email));
}

export const useBasketStore = create<BasketState>()(
  persist(
    (set) => ({
      itemsByCustomer: {},
      couponByCustomer: {},
      addItem: (email, product, quantity) =>
        set(({ itemsByCustomer }) => {
          const items = itemsByCustomer[email] ?? NO_ITEMS;
          const current = items.find((item) => item.productId === product.productId);
          const nextItems = current
            ? items.map((item) =>
                item.productId === product.productId
                  ? { ...item, ...product, quantity: toItemQuantity(item.quantity + quantity) }
                  : item,
              )
            : [...items, { ...product, quantity: toItemQuantity(quantity) }];

          return { itemsByCustomer: { ...itemsByCustomer, [email]: nextItems } };
        }),
      setQuantity: (email, productId, quantity) =>
        set(({ itemsByCustomer }) => ({
          itemsByCustomer: {
            ...itemsByCustomer,
            [email]: (itemsByCustomer[email] ?? NO_ITEMS).map((item) =>
              item.productId === productId ? { ...item, quantity: toItemQuantity(quantity) } : item,
            ),
          },
        })),
      removeItem: (email, productId) =>
        set(({ itemsByCustomer }) => ({
          itemsByCustomer: {
            ...itemsByCustomer,
            [email]: (itemsByCustomer[email] ?? NO_ITEMS).filter((item) => item.productId !== productId),
          },
        })),
      setCoupon: (email, couponCode) =>
        set(({ couponByCustomer }) => ({
          couponByCustomer: couponCode
            ? { ...couponByCustomer, [email]: couponCode }
            : omitCustomer(couponByCustomer, email),
        })),
      clearItems: (email) =>
        set(({ itemsByCustomer, couponByCustomer }) => ({
          itemsByCustomer: omitCustomer(itemsByCustomer, email),
          couponByCustomer: omitCustomer(couponByCustomer, email),
        })),
    }),
    {
      name: 'basket',
      partialize: ({ itemsByCustomer, couponByCustomer }) => ({ itemsByCustomer, couponByCustomer }),
    },
  ),
);

export function useBasketItems(): BasketItem[] {
  const email = useCustomerSessionStore((state) => state.email);

  return useBasketStore((state) => (email ? (state.itemsByCustomer[email] ?? NO_ITEMS) : NO_ITEMS));
}

export function useBasketCoupon(): string | null {
  const email = useCustomerSessionStore((state) => state.email);

  return useBasketStore((state) => (email ? (state.couponByCustomer[email] ?? null) : null));
}

export function useBasketItemCount(): number {
  const email = useCustomerSessionStore((state) => state.email);

  return useBasketStore((state) =>
    email ? (state.itemsByCustomer[email] ?? NO_ITEMS).reduce((count, item) => count + item.quantity, 0) : 0,
  );
}
