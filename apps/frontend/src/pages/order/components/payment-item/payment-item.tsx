import { useTranslation } from 'react-i18next';

import type { PaymentLineView } from '../../order.types.ts';
import { RefundItem } from '../refund-item/refund-item.tsx';
import { useStyles } from './use-payment-item.styles.ts';

interface PaymentItemProps {
  payment: PaymentLineView;
}

export function PaymentItem({ payment }: PaymentItemProps) {
  const { t } = useTranslation();
  const styles = useStyles({ status: payment.status });

  return (
    <li className={styles.root()}>
      <div className={styles.header()}>
        <p className={styles.provider()}>
          {payment.providerKey ? t(`name.${payment.providerKey}`, { ns: 'payment-providers' }) : payment.provider}
        </p>
        <p className={styles.amount()}>{payment.amount}</p>
      </div>
      <p className={styles.status()}>{t(`paymentStatus.${payment.status}`)}</p>
      <p className={styles.meta()}>{payment.createdAt}</p>
      {payment.failureReason && <p className={styles.meta()}>{t(`failureReason.${payment.failureReason}`)}</p>}
      {payment.refunds.map((refund) => (
        <RefundItem key={refund.id} refund={refund} />
      ))}
    </li>
  );
}
