import { useTranslation } from 'react-i18next';

import { Button } from '#ui/button/button.ts';
import { NumberField } from '#ui/number-field/number-field.tsx';

import type { AddToBasketState } from '../../product.types.ts';
import { BasketNote } from '../basket-note/basket-note.tsx';
import { useStyles } from './use-add-to-basket.styles.ts';

export function AddToBasket({
  quantity,
  minQuantity,
  maxQuantity,
  isDisabled,
  basketQuantity,
  isBasketFull,
  addCount,
  onQuantityChange,
  onAdd,
}: AddToBasketState) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <div className={styles.controls()}>
        <NumberField
          label={t('product.quantity')}
          value={quantity}
          minValue={minQuantity}
          maxValue={maxQuantity}
          onChange={onQuantityChange}
          isDisabled={isDisabled}
          className={styles.quantity()}
        />
        <Button size="lg" isDisabled={isDisabled} onPress={onAdd} className={styles.button()}>
          {t('product.addToBasket')}
        </Button>
      </div>
      {isBasketFull && <p className={styles.hint()}>{t('product.basketFull')}</p>}
      {basketQuantity > 0 && <BasketNote quantity={basketQuantity} addCount={addCount} />}
    </div>
  );
}
