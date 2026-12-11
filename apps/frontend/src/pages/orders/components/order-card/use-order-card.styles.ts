import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-2xl border border-border bg-surface px-5 py-4 transition-shadow has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-focus has-[a:hover]:shadow-md md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_10rem_8rem] md:gap-y-0',
    numberRow: 'col-start-1 row-start-1 flex items-center font-semibold text-heading',
    link: 'font-semibold text-heading outline-none after:absolute after:inset-0',
    meta: 'col-start-1 row-start-2 flex flex-col gap-1 md:col-start-2 md:row-start-1 md:flex-row md:items-center md:gap-4',
    date: 'text-sm text-muted',
    expiry: 'text-sm text-warning',
    status: 'col-start-2 row-start-1 self-center justify-self-end md:col-start-3 md:justify-self-start',
    total: 'col-start-2 row-start-2 text-right text-lg font-bold text-heading md:col-start-4 md:row-start-1',
  },
});
