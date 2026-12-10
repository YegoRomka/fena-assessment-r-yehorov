import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Button } from '#ui/button/button.ts';
import { TrashIcon } from '#ui/icons/icons.tsx';
import { NumberField } from '#ui/number-field/number-field.tsx';

import type { BasketLineState } from '../../basket.types.ts';
import { StockNote } from '../stock-note/stock-note.tsx';
import { useStyles } from './use-basket-line.styles.ts';

interface BasketLineProps {
  line: BasketLineState;
}

export function BasketLine({ line }: BasketLineProps) {
  const { t } = useTranslation();
  const styles = useStyles({ isUnavailable: line.isUnavailable });

  return (
    <li className={styles.root()}>
      <div className={styles.info()}>
        <Link to={line.path} className={styles.name()}>
          {line.name}
        </Link>
        {line.unitPrice && <p className={styles.meta()}>{t('basket.line.unitPrice', { price: line.unitPrice })}</p>}
        {line.discount && <p className={styles.discount()}>{t('basket.line.discount', { amount: line.discount })}</p>}
        {line.stockNote && <StockNote {...line.stockNote} />}
        {line.errorCode && (
          <p role="alert" className={styles.error()}>
            {t(line.errorCode, { ns: 'errors' })}
          </p>
        )}
      </div>
      <NumberField
        label={t('basket.line.quantity', { name: line.name })}
        value={line.quantity}
        minValue={line.minQuantity}
        maxValue={line.maxQuantity}
        onChange={line.onQuantityChange}
        className={styles.quantity()}
      />
      <p className={styles.total()}>{line.total}</p>
      <Button
        variant="ghost"
        isIconOnly
        aria-label={t('basket.line.remove', { name: line.name })}
        onPress={line.onRemove}
        className={styles.remove()}
      >
        <TrashIcon />
      </Button>
    </li>
  );
}
