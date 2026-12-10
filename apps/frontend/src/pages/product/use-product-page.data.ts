import { useQuery } from '@tanstack/react-query';

import { useCataloguePricing } from '#modules/customers/customers.store.ts';
import { getProduct, productsQueryKeys } from '#modules/products/products.api.ts';

export function useProductData(productId: string) {
  const pricing = useCataloguePricing();

  return useQuery({
    queryKey: productsQueryKeys.detail(productId, pricing),
    queryFn: () => getProduct(productId, pricing),
  });
}
