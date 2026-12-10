import { useStyles } from './use-product-prices.styles.ts';

interface ProductPricesProps {
  prices: string[];
  size?: 'md' | 'lg';
  className?: string;
}

export function ProductPrices({ prices, size, className }: ProductPricesProps) {
  const styles = useStyles({ size });
  const [mainPrice, ...otherPrices] = prices;

  return (
    <p className={styles.root({ class: className })}>
      <span className={styles.mainPrice()}>{mainPrice}</span>
      {otherPrices.map((price) => (
        <span key={price} className={styles.otherPrice()}>
          {price}
        </span>
      ))}
    </p>
  );
}
