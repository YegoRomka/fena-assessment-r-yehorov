import { useStyles } from './use-product-prices.styles.ts';

interface ProductPricesProps {
  prices: string[];
}

export function ProductPrices({ prices }: ProductPricesProps) {
  const styles = useStyles();
  const [mainPrice, ...otherPrices] = prices;

  return (
    <p className={styles.root()}>
      <span className={styles.mainPrice()}>{mainPrice}</span>
      {otherPrices.map((price) => (
        <span key={price} className={styles.otherPrice()}>
          {price}
        </span>
      ))}
    </p>
  );
}
