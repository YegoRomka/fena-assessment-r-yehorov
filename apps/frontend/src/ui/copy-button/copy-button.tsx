import type { ReactNode } from 'react';

import { Button } from '#ui/button/button.ts';
import { CheckIcon, CopyIcon } from '#ui/icons/icons.tsx';

import { useStyles } from './use-copy-button.styles.ts';
import { useCopyButton } from './use-copy-button.ts';

interface CopyButtonProps {
  value: string;
  label: string;
  copiedLabel: string;
  children: ReactNode;
  className?: string;
}

export function CopyButton({ value, label, copiedLabel, children, className }: CopyButtonProps) {
  const { isCopied, handleCopy } = useCopyButton(value);
  const styles = useStyles({ isCopied });

  return (
    <>
      <Button variant="ghost" aria-label={label} onPress={handleCopy} className={styles.root({ class: className })}>
        {children}
        {isCopied ? <CheckIcon className={styles.icon()} /> : <CopyIcon className={styles.icon()} />}
      </Button>
      <span role="status" className={styles.status()}>
        {isCopied ? copiedLabel : ''}
      </span>
    </>
  );
}
