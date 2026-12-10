import type { ReactNode, SVGProps } from 'react';

import { useStyles } from './use-icon.styles.ts';

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'>;

export function Icon({ className, children, ...props }: IconProps & { children: ReactNode }) {
  const styles = useStyles({ class: className });

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={styles}
      {...props}
    >
      {children}
    </svg>
  );
}
