import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'mt-2 flex flex-col gap-1 border-t border-border pt-2',
    status: 'text-sm font-semibold',
    meta: 'text-sm text-muted',
  },
  variants: {
    status: {
      pending: { status: 'text-warning' },
      succeeded: { status: 'text-success' },
      failed: { status: 'text-danger' },
    },
  },
});
