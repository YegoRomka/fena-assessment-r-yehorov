import { useTranslation } from 'react-i18next';

import type { PaymentLineView } from '../../order.types.ts';
import { PaymentItem } from '../payment-item/payment-item.tsx';
import { useStyles } from './use-payment-history.styles.ts';

interface PaymentHistoryProps {
  payments: PaymentLineView[];
}

export function PaymentHistory({ payments }: PaymentHistoryProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <section aria-labelledby="payment-history-title" className={styles.root()}>
      <h2 id="payment-history-title" className={styles.title()}>
        {t('order.payments.title')}
      </h2>
      {payments.length === 0 && <p className={styles.empty()}>{t('order.payments.empty')}</p>}
      {payments.length > 0 && (
        <ul className={styles.list()}>
          {payments.map((payment) => (
            <PaymentItem key={payment.id} payment={payment} />
          ))}
        </ul>
      )}
    </section>
  );
}
