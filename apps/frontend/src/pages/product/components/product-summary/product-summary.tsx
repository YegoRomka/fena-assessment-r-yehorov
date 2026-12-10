import { useTranslation } from 'react-i18next';

import { ProductPrices } from '#modules/products/components/product-prices/product-prices.tsx';

import type { ProductDetailsView } from '../../product.types.ts';
import { useStyles } from './use-product-summary.styles.ts';

interface ProductSummaryProps {
  product: ProductDetailsView;
}

export function ProductSummary({ product }: ProductSummaryProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <p className={styles.category()}>{product.category}</p>
      <h1 className={styles.name()}>{product.name}</h1>
      <p className={styles.description()}>{product.description}</p>
      <ProductPrices prices={product.prices} size="lg" className={styles.prices()} />
      <p className={styles.vatNote()}>{t('product.vatNote')}</p>
      {product.availableQuantity !== null && (
        <p className={styles.stock({ isOutOfStock: product.availableQuantity === 0 })}>
          {t('product.availableQuantity', { count: product.availableQuantity })}
        </p>
      )}
    </div>
  );
}
