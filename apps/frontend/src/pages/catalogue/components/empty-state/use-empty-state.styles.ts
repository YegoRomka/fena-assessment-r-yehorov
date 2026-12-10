import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col items-center gap-3 rounded-2xl bg-surface-secondary px-6 py-12 text-center',
    title: 'text-lg font-semibold text-heading',
    description: 'text-sm text-muted',
  },
});
