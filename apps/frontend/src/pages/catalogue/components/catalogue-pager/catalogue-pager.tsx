import { useTranslation } from 'react-i18next';

import { Button } from '#ui/button/button.ts';

import type { PagerState } from '../../catalogue.types.ts';
import { useStyles } from './use-catalogue-pager.styles.ts';

export function CataloguePager({ page, totalPages, hasPrevious, hasNext, onPrevious, onNext }: PagerState) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <nav aria-label={t('catalogue.pager.label')} className={styles.root()}>
      <Button variant="secondary" isDisabled={!hasPrevious} onPress={onPrevious}>
        {t('catalogue.pager.previous')}
      </Button>
      <span className={styles.summary()}>{t('catalogue.pager.summary', { page, pages: totalPages })}</span>
      <Button variant="secondary" isDisabled={!hasNext} onPress={onNext}>
        {t('catalogue.pager.next')}
      </Button>
    </nav>
  );
}
