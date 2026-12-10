import { Chip as HeroChip } from '@heroui/react';
import type { ReactNode } from 'react';

import { useStyles } from './use-chip.styles.ts';

interface ChipProps {
  label: string;
  description?: string;
  icon?: ReactNode;
  className?: string;
}

export function Chip({ label, description, icon, className }: ChipProps) {
  const styles = useStyles();

  return (
    <HeroChip variant="tertiary" size="lg" className={styles.root({ class: className })}>
      {icon}
      {description && <span className={styles.description()}>{description}</span>}
      {label}
    </HeroChip>
  );
}
