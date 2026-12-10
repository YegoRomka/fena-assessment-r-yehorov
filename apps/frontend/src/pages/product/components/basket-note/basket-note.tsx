import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';

import { useStyles } from './use-basket-note.styles.ts';
import { useBasketNote } from './use-basket-note.ts';

interface BasketNoteProps {
  quantity: number;
  addCount: number;
}

export function BasketNote({ quantity, addCount }: BasketNoteProps) {
  const { t } = useTranslation();
  const { noteRef } = useBasketNote(addCount);
  const styles = useStyles();

  return (
    <p ref={noteRef} role="status" className={styles.root()}>
      {t('product.inBasket', { count: quantity })}
      <Link to={PATHS.basket} className={styles.link()}>
        {t('product.viewBasket')}
      </Link>
    </p>
  );
}
