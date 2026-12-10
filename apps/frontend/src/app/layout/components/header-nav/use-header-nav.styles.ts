import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'hidden items-center gap-1 lg:flex',
    link: 'rounded-full px-3 py-2 text-sm font-semibold text-heading transition-colors hover:bg-surface-secondary aria-[current=page]:bg-surface-tertiary',
  },
});
