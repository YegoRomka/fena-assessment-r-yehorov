import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-2 border-t border-border pt-4 text-sm transition-opacity',
    row: 'flex justify-between gap-4 text-muted',
    discount: 'flex justify-between gap-4 text-success',
    total: 'mt-2 flex justify-between gap-4 border-t border-border pt-4 text-base font-bold text-heading',
  },
  variants: {
    isUpdating: {
      true: { root: 'opacity-60' },
    },
  },
});
