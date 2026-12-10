import { useTranslation } from 'react-i18next';

import type { StockNoteView } from '../../basket.types.ts';
import { useStyles } from './use-stock-note.styles.ts';

export function StockNote({ status, count }: StockNoteView) {
  const { t } = useTranslation();
  const styles = useStyles({ status });

  return (
    <p role={status === 'available' ? undefined : 'alert'} className={styles.root()}>
      {status === 'available' && t('basket.line.stock.available', { count })}
      {status === 'short' && t('basket.line.stock.short', { count })}
      {status === 'out' && t('basket.line.stock.out')}
    </p>
  );
}
