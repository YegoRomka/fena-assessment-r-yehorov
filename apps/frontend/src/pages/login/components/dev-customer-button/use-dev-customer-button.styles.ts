import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'h-auto justify-between gap-4 rounded-xl px-4 py-3 text-left',
    identity: 'flex min-w-0 flex-col',
    name: 'truncate text-sm font-semibold text-heading',
    email: 'truncate text-xs text-muted',
    region: 'shrink-0 text-xs font-semibold text-muted',
  },
});
