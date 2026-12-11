import { useStyles } from './use-count-badge.styles.ts';

interface CountBadgeProps {
  value: string;
  label: string;
  placement?: 'inline' | 'corner';
}

export function CountBadge({ value, label, placement }: CountBadgeProps) {
  const styles = useStyles({ placement });

  return (
    <span className={styles.root()}>
      <span aria-hidden>{value}</span>
      <span className={styles.label()}>{label}</span>
    </span>
  );
}
