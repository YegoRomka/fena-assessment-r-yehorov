import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'group flex flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold text-muted aria-[current=page]:text-heading',
    iconWrapper:
      'relative flex h-7 w-12 items-center justify-center rounded-full transition-colors group-aria-[current=page]:bg-surface-tertiary',
  },
});
