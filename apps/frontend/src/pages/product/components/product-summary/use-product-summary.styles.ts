import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-2',
    category: 'text-sm text-muted',
    name: 'text-section font-bold text-heading',
    description: 'text-muted',
    prices: 'pt-4',
    vatNote: 'text-sm text-muted',
    stock: 'pt-2 text-sm font-semibold text-heading',
  },
  variants: {
    isOutOfStock: {
      true: { stock: 'text-danger' },
    },
  },
});
