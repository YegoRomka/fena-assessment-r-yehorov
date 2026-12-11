import { useTranslation } from 'react-i18next';

import type { PaymentNoticeStatus } from '../../order.types.ts';
import { useStyles } from './use-payment-notice.styles.ts';

interface PaymentNoticeProps {
  status: PaymentNoticeStatus;
}

export function PaymentNotice({ status }: PaymentNoticeProps) {
  const { t } = useTranslation();
  const styles = useStyles({ status });

  return (
    <div role="status" className={styles.root()}>
      <p className={styles.title()}>{t(`order.paymentNotice.${status}.title`)}</p>
      <p className={styles.description()}>{t(`order.paymentNotice.${status}.description`)}</p>
    </div>
  );
}
