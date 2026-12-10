import { useTranslation } from 'react-i18next';

import type { ProductCardView } from '../../catalogue.types.ts';
import { ProductPrices } from '../product-prices/product-prices.tsx';
import { useStyles } from './use-product-card.styles.ts';

interface ProductCardProps {
  product: ProductCardView;
}

export function ProductCard({ product }: ProductCardProps) {
  const { t } = useTranslation();
  const styles = useStyles({ isAvailable: product.isAvailable });

  return (
    <article className={styles.root()}>
      <div className={styles.media()}>
        <img src={product.imageUrl} alt="" loading="lazy" className={styles.image()} />
        {!product.isAvailable && <span className={styles.badge()}>{t('catalogue.unavailable')}</span>}
      </div>
      <div className={styles.body()}>
        <p className={styles.category()}>{product.category}</p>
        <h3 className={styles.name()}>{product.name}</h3>
        <p className={styles.description()}>{product.description}</p>
        <ProductPrices prices={product.prices} />
      </div>
    </article>
  );
}
