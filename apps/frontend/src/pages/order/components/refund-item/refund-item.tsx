import { useTranslation } from 'react-i18next';

import type { RefundLineView } from '../../order.types.ts';
import { useStyles } from './use-refund-item.styles.ts';

interface RefundItemProps {
  refund: RefundLineView;
}

export function RefundItem({ refund }: RefundItemProps) {
  const { t } = useTranslation();
  const styles = useStyles({ status: refund.status });

  return (
    <div className={styles.root()}>
      <p className={styles.status()}>
        {t(`refundStatus.${refund.status}`)} · {t(`refundReason.${refund.reason}`)}
      </p>
      <p className={styles.meta()}>{refund.createdAt}</p>
      {refund.failureReason && <p className={styles.meta()}>{t(`failureReason.${refund.failureReason}`)}</p>}
    </div>
  );
}
