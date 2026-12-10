import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { ProductPrices } from '#modules/products/components/product-prices/product-prices.tsx';

import type { ProductCardView } from '../../catalogue.types.ts';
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
        <h3 className={styles.name()}>
          <Link to={product.path} className={styles.link()}>
            {product.name}
          </Link>
        </h3>
        <p className={styles.description()}>{product.description}</p>
        <ProductPrices prices={product.prices} className={styles.prices()} />
      </div>
    </article>
  );
}
