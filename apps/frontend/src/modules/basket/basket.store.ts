import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { useCustomerSessionStore } from '#modules/customers/customers.store.ts';

import { toItemQuantity } from './helpers/to-item-quantity.ts';

export interface BasketItem {
  productId: string;
  quantity: number;
}

interface BasketState {
  itemsByCustomer: Record<string, BasketItem[]>;
  addItem: (email: string, productId: string, quantity: number) => void;
  setQuantity: (email: string, productId: string, quantity: number) => void;
  removeItem: (email: string, productId: string) => void;
}

const NO_ITEMS: BasketItem[] = [];

export const useBasketStore = create<BasketState>()(
  persist(
    (set) => ({
      itemsByCustomer: {},
      addItem: (email, productId, quantity) =>
        set(({ itemsByCustomer }) => {
          const items = itemsByCustomer[email] ?? NO_ITEMS;
          const current = items.find((item) => item.productId === productId);
          const nextItems = current
            ? items.map((item) =>
                item.productId === productId ? { ...item, quantity: toItemQuantity(item.quantity + quantity) } : item,
              )
            : [...items, { productId, quantity: toItemQuantity(quantity) }];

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
    }),
    {
      name: 'basket',
      partialize: ({ itemsByCustomer }) => ({ itemsByCustomer }),
    },
  ),
);

export function useBasketItems(): BasketItem[] {
  const email = useCustomerSessionStore((state) => state.email);

  return useBasketStore((state) => (email ? (state.itemsByCustomer[email] ?? NO_ITEMS) : NO_ITEMS));
}
