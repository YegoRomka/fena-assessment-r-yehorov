import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'grid grid-cols-2 gap-3 md:grid-cols-5',
    item: 'flex items-center justify-between gap-2 rounded-2xl border border-border bg-surface px-4 py-3 first:col-span-2 md:flex-col md:items-start md:justify-start md:p-4 md:first:col-span-1',
    badge: 'self-center whitespace-nowrap md:self-start',
    count: 'text-xl font-bold text-heading md:text-2xl',
  },
});
