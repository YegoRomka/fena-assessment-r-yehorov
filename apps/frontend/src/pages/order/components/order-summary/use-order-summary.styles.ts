import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-5 rounded-2xl bg-surface-secondary p-5 lg:sticky lg:top-[calc(var(--spacing-header-desktop)+1.5rem)] lg:p-6',
    title: 'text-lg font-bold text-heading',
    coupon: 'text-sm text-muted',
  },
});
