import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-1 rounded-2xl border border-border p-4',
    header: 'flex items-baseline justify-between gap-4',
    provider: 'font-semibold text-heading',
    amount: 'font-semibold text-heading',
    status: 'text-sm font-semibold',
    meta: 'text-sm text-muted',
  },
  variants: {
    status: {
      pending: { status: 'text-warning' },
      succeeded: { status: 'text-success' },
      failed: { status: 'text-danger' },
      canceled: { status: 'text-muted' },
    },
  },
});
