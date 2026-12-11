import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex items-start justify-between gap-4 py-4',
    info: 'flex min-w-0 flex-col gap-1',
    name: 'font-semibold text-heading hover:underline',
    meta: 'text-sm text-muted',
    discount: 'text-sm text-success',
    total: 'font-semibold whitespace-nowrap text-heading',
  },
});
