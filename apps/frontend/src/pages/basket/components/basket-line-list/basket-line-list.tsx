import type { BasketLineState } from '../../basket.types.ts';
import { BasketLine } from '../basket-line/basket-line.tsx';
import { useStyles } from './use-basket-line-list.styles.ts';

interface BasketLineListProps {
  lines: BasketLineState[];
}

export function BasketLineList({ lines }: BasketLineListProps) {
  const styles = useStyles();

  return (
    <ul className={styles.root()}>
      {lines.map((line) => (
        <BasketLine key={line.productId} line={line} />
      ))}
    </ul>
  );
}
