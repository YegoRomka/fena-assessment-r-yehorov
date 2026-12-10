import type { ErrorCode } from '@orders/shared';
import { useTranslation } from 'react-i18next';

import { Button } from '#ui/button/button.ts';

import { useStyles } from './use-error-state.styles.ts';

interface ErrorStateProps {
  errorCode: ErrorCode;
  onRetry: () => void;
}

export function ErrorState({ errorCode, onRetry }: ErrorStateProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div role="alert" className={styles.root()}>
      <p className={styles.title()}>{t('catalogue.error')}</p>
      <p className={styles.message()}>{t(errorCode, { ns: 'errors' })}</p>
      <Button variant="secondary" onPress={onRetry}>
        {t('catalogue.retry')}
      </Button>
    </div>
  );
}
