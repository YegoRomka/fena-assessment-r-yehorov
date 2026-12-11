import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'relative flex flex-col gap-2 rounded-2xl border border-border bg-surface p-5 transition-shadow has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-focus has-[a:hover]:shadow-md',
    header: 'flex items-start justify-between gap-3',
    numberRow: 'flex items-center font-semibold text-heading',
    link: 'font-semibold text-heading outline-none after:absolute after:inset-0',
    date: 'text-sm text-muted',
    total: 'pt-2 text-lg font-bold text-heading',
    expiry: 'text-sm text-warning',
  },
});
