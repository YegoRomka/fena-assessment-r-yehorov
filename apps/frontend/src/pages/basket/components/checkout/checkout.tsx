import { useTranslation } from 'react-i18next';

import { Button } from '#ui/button/button.ts';

import type { CheckoutState } from '../../basket.types.ts';
import { useStyles } from './use-checkout.styles.ts';

export function Checkout({ canPlaceOrder, hasUnavailableItems, isPending, errorCode, onPlaceOrder }: CheckoutState) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <Button
        size="lg"
        isDisabled={!canPlaceOrder}
        isPending={isPending}
        onPress={onPlaceOrder}
        className={styles.button()}
      >
        {t('basket.checkout.placeOrder')}
      </Button>
      {hasUnavailableItems && <p className={styles.hint()}>{t('basket.checkout.unavailableItems')}</p>}
      {errorCode && (
        <p role="alert" className={styles.error()}>
          {t(errorCode, { ns: 'errors' })}
        </p>
      )}
      <p className={styles.hint()}>{t('basket.checkout.note')}</p>
    </div>
  );
}
