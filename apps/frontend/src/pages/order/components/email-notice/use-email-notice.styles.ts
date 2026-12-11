import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-2 rounded-2xl p-4',
    title: 'font-semibold',
    list: 'flex flex-col gap-0.5 text-sm',
    date: 'opacity-70',
    description: 'text-sm',
    error: 'text-sm text-danger',
    action: 'self-start',
  },
  variants: {
    status: {
      failed: { root: 'bg-warning-soft text-warning-soft-foreground' },
      resent: { root: 'bg-success-soft text-success-soft-foreground' },
    },
  },
});
