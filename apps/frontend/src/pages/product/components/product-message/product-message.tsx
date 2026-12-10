import type { ReactNode } from 'react';

import { useStyles } from './use-product-message.styles.ts';

interface ProductMessageProps {
  title: string;
  description: string;
  tone?: 'neutral' | 'danger';
  action?: ReactNode;
}

export function ProductMessage({ title, description, tone, action }: ProductMessageProps) {
  const styles = useStyles({ tone });

  return (
    <div role={tone === 'danger' ? 'alert' : undefined} className={styles.root()}>
      <h1 className={styles.title()}>{title}</h1>
      <p className={styles.description()}>{description}</p>
      {action}
    </div>
  );
}
