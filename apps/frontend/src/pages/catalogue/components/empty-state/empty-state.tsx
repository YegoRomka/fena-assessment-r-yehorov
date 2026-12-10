import { useTranslation } from 'react-i18next';

import { Button } from '#ui/button/button.ts';

import { useStyles } from './use-empty-state.styles.ts';

interface EmptyStateProps {
  onReset: () => void;
}

export function EmptyState({ onReset }: EmptyStateProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <p className={styles.title()}>{t('catalogue.empty.title')}</p>
      <p className={styles.description()}>{t('catalogue.empty.description')}</p>
      <Button variant="secondary" onPress={onReset}>
        {t('catalogue.empty.reset')}
      </Button>
    </div>
  );
}
