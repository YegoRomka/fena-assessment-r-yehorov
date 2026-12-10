import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { PRODUCTS_SECTION_ID } from '../../catalogue.constants.ts';
import { useStyles } from './use-hero-content.styles.ts';

interface HeroContentProps {
  onShopNow: (event: MouseEvent<HTMLAnchorElement>) => void;
}

export function HeroContent({ onShopNow }: HeroContentProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <h1 className={styles.title()}>
        {t('catalogue.hero.title')}
        <span className={styles.titleAccent()}>{t('catalogue.hero.accent')}</span>
      </h1>
      <a href={`#${PRODUCTS_SECTION_ID}`} onClick={onShopNow} className={styles.cta()}>
        {t('catalogue.hero.cta')}
      </a>
    </div>
  );
}
