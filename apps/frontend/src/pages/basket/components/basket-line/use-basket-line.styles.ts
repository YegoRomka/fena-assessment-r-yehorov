import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-5 md:grid-cols-[minmax(0,1fr)_8rem_7rem_auto]',
    info: 'flex min-w-0 flex-col gap-1',
    name: 'font-semibold text-heading hover:underline',
    meta: 'text-sm text-muted',
    discount: 'text-sm text-success',
    error: 'text-sm text-danger',
    quantity: 'w-32 [&_label]:sr-only',
    total: 'text-right font-semibold text-heading',
    remove: 'col-start-2 row-start-1 justify-self-end md:col-start-4',
  },
  variants: {
    isUnavailable: {
      true: { name: 'text-muted' },
    },
  },
});
