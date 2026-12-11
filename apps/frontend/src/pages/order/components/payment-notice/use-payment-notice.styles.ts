import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-1 rounded-2xl p-4',
    title: 'font-semibold',
    description: 'text-sm',
  },
  variants: {
    status: {
      checking: { root: 'bg-warning-soft text-warning-soft-foreground' },
      succeeded: { root: 'bg-success-soft text-success-soft-foreground' },
      failed: { root: 'bg-danger-soft text-danger-soft-foreground' },
      canceled: { root: 'bg-surface-secondary text-foreground' },
    },
  },
});
