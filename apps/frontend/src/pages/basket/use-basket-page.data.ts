import { keepPreviousData, skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { CreateOrderBody, PreviewOrderBody } from '#common/api/api-types.ts';
import { toErrorCode } from '#common/api/to-error-code.ts';
import { couponsQueryKeys, getAvailableCouponList } from '#modules/coupons/coupons.api.ts';
import { createOrder, ordersQueryKeys, previewOrder } from '#modules/orders/orders.api.ts';
import { productsQueryKeys } from '#modules/products/products.api.ts';

import { COUPON_ERROR_CODES } from './basket.constants.ts';
import type { BasketPreview } from './basket.types.ts';

async function previewBasket(email: string, body: PreviewOrderBody): Promise<BasketPreview> {
  try {
    return { preview: await previewOrder(email, body), couponErrorCode: null };
  } catch (error) {
    const errorCode = toErrorCode(error);

    if (!body.couponCode || !COUPON_ERROR_CODES.includes(errorCode)) {
      throw error;
    }

    return { preview: await previewOrder(email, { items: body.items }), couponErrorCode: errorCode };
  }
}

export function useBasketPreviewData(email: string | null, body: PreviewOrderBody) {
  return useQuery({
    queryKey: ordersQueryKeys.preview(email ?? '', body),
    queryFn: email && body.items.length > 0 ? () => previewBasket(email, body) : skipToken,
    placeholderData: keepPreviousData,
  });
}

export function useAvailableCouponListData(email: string | null) {
  return useQuery({
    queryKey: couponsQueryKeys.availableList(email ?? ''),
    queryFn: email ? () => getAvailableCouponList(email) : skipToken,
  });
}

export function useCreateOrderData(email: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateOrderBody) => {
      if (!email) {
        throw new Error('A customer must be signed in to create an order');
      }

      return createOrder(email, body);
    },
    onSuccess: (order) => {
      if (email) {
        queryClient.setQueryData(ordersQueryKeys.detail(email, order.id), order);
      }

      void queryClient.invalidateQueries({ queryKey: ordersQueryKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: couponsQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: productsQueryKeys.all });
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: ordersQueryKeys.previews() });
      void queryClient.invalidateQueries({ queryKey: couponsQueryKeys.all });
    },
  });
}
