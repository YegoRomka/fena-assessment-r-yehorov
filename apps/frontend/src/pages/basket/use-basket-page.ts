import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { toErrorCode } from '#common/api/to-error-code.ts';
import { useDebouncedValue } from '#common/hooks/use-debounced-value.ts';
import { toOrderPath } from '#common/routing/helpers/to-order-path.ts';
import { MIN_ITEM_QUANTITY } from '#modules/basket/basket.constants.ts';
import { useBasketCoupon, useBasketItems, useBasketStore } from '#modules/basket/basket.store.ts';
import { toMaxItemQuantity } from '#modules/basket/helpers/to-max-item-quantity.ts';
import { NO_COUPON } from '#modules/coupons/coupons.constants.ts';
import { toCouponCode } from '#modules/coupons/helpers/to-coupon-code.ts';
import { toCouponOptions } from '#modules/coupons/helpers/to-coupon-options.ts';
import { useCustomerSessionStore } from '#modules/customers/customers.store.ts';
import { toOrderTotalsView } from '#modules/orders/helpers/to-order-totals-view.ts';

import { PREVIEW_DEBOUNCE_MS } from './basket.constants.ts';
import type { BasketErrorState, BasketLineState, BasketSummaryState } from './basket.types.ts';
import { toBasketLineViews } from './helpers/to-basket-line-views.ts';
import { toBasketPageStatus } from './helpers/to-basket-page-status.ts';
import { toOrderItemInputs } from './helpers/to-order-item-inputs.ts';
import { useAvailableCouponListData, useBasketPreviewData, useCreateOrderData } from './use-basket-page.data.ts';

export function useBasketPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const email = useCustomerSessionStore((state) => state.email);
  const items = useBasketItems();
  const setQuantity = useBasketStore((state) => state.setQuantity);
  const removeItem = useBasketStore((state) => state.removeItem);
  const clearItems = useBasketStore((state) => state.clearItems);
  const setCoupon = useBasketStore((state) => state.setCoupon);
  const couponCode = useBasketCoupon() ?? undefined;
  const debouncedItems = useDebouncedValue(items, PREVIEW_DEBOUNCE_MS);

  const preview = useBasketPreviewData(email, { items: toOrderItemInputs(debouncedItems), couponCode });
  const coupons = useAvailableCouponListData(email);
  const createOrder = useCreateOrderData(email);

  const previewData = preview.data?.preview;
  const couponErrorCode = preview.data?.couponErrorCode ?? null;
  const isUpdating = debouncedItems !== items || preview.isPlaceholderData || preview.isFetching;
  const hasUnavailableItems = (previewData?.unavailableItems.length ?? 0) > 0;
  const hasOrderableItems = (previewData?.items.length ?? 0) > 0;

  const handleQuantityChange = (productId: string, quantity: number) => {
    if (email) {
      createOrder.reset();
      setQuantity(email, productId, quantity);
    }
  };

  const handleRemove = (productId: string) => {
    if (email) {
      createOrder.reset();
      removeItem(email, productId);
    }
  };

  const handleCouponChange = (value: string) => {
    if (email) {
      createOrder.reset();
      setCoupon(email, toCouponCode(value));
    }
  };

  const handlePlaceOrder = () => {
    createOrder.mutate(
      { items: toOrderItemInputs(items), couponCode },
      {
        onSuccess: (order) => {
          if (email) {
            clearItems(email);
          }

          void navigate(toOrderPath(order.id));
        },
      },
    );
  };

  const handleRetry = () => {
    void preview.refetch();
  };

  const lines: BasketLineState[] = toBasketLineViews(items, previewData).map((line) => ({
    ...line,
    minQuantity: MIN_ITEM_QUANTITY,
    maxQuantity: Math.max(toMaxItemQuantity(line.availableQuantity), line.quantity, MIN_ITEM_QUANTITY),
    onQuantityChange: (quantity) => handleQuantityChange(line.productId, quantity),
    onRemove: () => handleRemove(line.productId),
  }));

  const summary: BasketSummaryState = {
    totals: previewData ? toOrderTotalsView(previewData) : null,
    isUpdating,
    coupon: {
      value: couponCode ?? NO_COUPON,
      options: toCouponOptions(coupons.data ?? [], t),
      hasCoupons: (coupons.data?.length ?? 0) > 0,
      errorCode: couponErrorCode,
      onChange: handleCouponChange,
    },
    checkout: {
      canPlaceOrder: !isUpdating && hasOrderableItems && !hasUnavailableItems && !couponErrorCode,
      hasUnavailableItems,
      isPending: createOrder.isPending,
      errorCode: createOrder.isError ? toErrorCode(createOrder.error) : null,
      onPlaceOrder: handlePlaceOrder,
    },
  };

  const error: BasketErrorState = { errorCode: toErrorCode(preview.error), onRetry: handleRetry };

  return {
    status: toBasketPageStatus(items.length, preview.isPending, preview.data !== undefined),
    lines,
    summary,
    error,
  };
}
