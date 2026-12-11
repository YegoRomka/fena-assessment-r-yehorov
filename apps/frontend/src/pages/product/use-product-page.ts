import { useState, type MouseEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';

import { toErrorCode } from '#common/api/to-error-code.ts';
import { toReturnToState } from '#common/routing/helpers/to-return-to-state.ts';
import { FIRST_LOCATION_KEY } from '#common/routing/routing.constants.ts';
import { MIN_ITEM_QUANTITY } from '#modules/basket/basket.constants.ts';
import { useBasketItems, useBasketStore } from '#modules/basket/basket.store.ts';
import { toItemQuantity } from '#modules/basket/helpers/to-item-quantity.ts';
import { toMaxItemQuantity } from '#modules/basket/helpers/to-max-item-quantity.ts';
import { useCustomerSessionStore } from '#modules/customers/customers.store.ts';

import { toProductDetailsView } from './helpers/to-product-details-view.ts';
import { toProductPageStatus } from './helpers/to-product-page-status.ts';
import type { AddToBasketState, ProductErrorState } from './product.types.ts';
import { useProductData } from './use-product-page.data.ts';

export function useProductPage() {
  const { productId = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const email = useCustomerSessionStore((state) => state.email);
  const addItem = useBasketStore((state) => state.addItem);
  const basketItems = useBasketItems();
  const [quantity, setQuantity] = useState(MIN_ITEM_QUANTITY);
  const [addCount, setAddCount] = useState(0);
  const product = useProductData(productId);

  const errorCode = product.isError ? toErrorCode(product.error) : null;
  const details = product.data ? toProductDetailsView(product.data) : null;
  const basketQuantity = basketItems.find((item) => item.productId === productId)?.quantity ?? 0;
  const remainingQuantity = toMaxItemQuantity(details?.availableQuantity ?? null, basketQuantity);
  const maxQuantity = Math.max(remainingQuantity, MIN_ITEM_QUANTITY);

  const handleBack = (event: MouseEvent<HTMLAnchorElement>) => {
    if (location.key !== FIRST_LOCATION_KEY) {
      event.preventDefault();
      void navigate(-1);
    }
  };

  const handleQuantityChange = (value: number) => {
    setQuantity(Math.min(toItemQuantity(value), maxQuantity));
  };

  const handleAdd = () => {
    if (email && product.data) {
      addItem(email, { productId, name: product.data.name }, Math.min(quantity, maxQuantity));
      setQuantity(MIN_ITEM_QUANTITY);
      setAddCount((count) => count + 1);
    }
  };

  const handleRetry = () => {
    void product.refetch();
  };

  const addToBasket: AddToBasketState = {
    quantity: Math.min(quantity, maxQuantity),
    minQuantity: MIN_ITEM_QUANTITY,
    maxQuantity,
    isDisabled: !details?.isAvailable || remainingQuantity < MIN_ITEM_QUANTITY,
    basketQuantity,
    isBasketFull: basketQuantity > 0 && remainingQuantity < MIN_ITEM_QUANTITY,
    addCount,
    onQuantityChange: handleQuantityChange,
    onAdd: handleAdd,
  };

  const error: ProductErrorState = { errorCode: toErrorCode(product.error), onRetry: handleRetry };

  return {
    status: toProductPageStatus(product.isPending, errorCode),
    product: details,
    isSignedIn: email !== null,
    signInState: toReturnToState(location),
    addToBasket,
    error,
    onBack: handleBack,
  };
}
