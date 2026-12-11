import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'inline-flex items-center self-start rounded-full px-3 py-1 text-xs font-semibold',
  },
  variants: {
    status: {
      new: { root: 'bg-warning-soft text-warning-soft-foreground' },
      paid: { root: 'bg-success-soft text-success-soft-foreground' },
      canceled: { root: 'bg-surface-tertiary text-muted' },
      expired: { root: 'bg-surface-tertiary text-muted' },
      refunded: { root: 'bg-accent-soft text-accent-soft-foreground' },
    },
  },
});
