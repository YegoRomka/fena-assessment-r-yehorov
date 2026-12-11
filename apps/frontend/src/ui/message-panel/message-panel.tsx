import type { ReactNode } from 'react';

import { useStyles } from './use-message-panel.styles.ts';

interface MessagePanelProps {
  title: string;
  description: string;
  tone?: 'neutral' | 'danger';
  titleLevel?: 'h1' | 'h2' | 'h3';
  action?: ReactNode;
  className?: string;
}

export function MessagePanel({
  title,
  description,
  tone,
  titleLevel: Title = 'h2',
  action,
  className,
}: MessagePanelProps) {
  const styles = useStyles({ tone });

  return (
    <div role={tone === 'danger' ? 'alert' : undefined} className={styles.root({ class: className })}>
      <Title className={styles.title()}>{title}</Title>
      <p className={styles.description()}>{description}</p>
      {action}
    </div>
  );
}
