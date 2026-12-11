import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'hidden items-center gap-1 lg:flex',
    link: 'inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-heading transition-colors hover:bg-surface-secondary aria-[current=page]:bg-surface-tertiary',
  },
});
