import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';

import { useStyles } from './use-basket-message.styles.ts';

interface BasketMessageProps {
  title: string;
  description: string;
  tone?: 'neutral' | 'danger';
  hasShopLink?: boolean;
  action?: ReactNode;
}

export function BasketMessage({ title, description, tone, hasShopLink, action }: BasketMessageProps) {
  const { t } = useTranslation();
  const styles = useStyles({ tone });

  return (
    <div role={tone === 'danger' ? 'alert' : undefined} className={styles.root()}>
      <h2 className={styles.title()}>{title}</h2>
      <p className={styles.description()}>{description}</p>
      {hasShopLink && (
        <Link to={PATHS.shop} className={styles.link()}>
          {t('basket.empty.shop')}
        </Link>
      )}
      {action}
    </div>
  );
}
