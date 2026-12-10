import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-0.5 border-b border-border px-3 pt-3 pb-2',
    name: 'truncate text-sm font-semibold text-heading',
    email: 'truncate text-xs text-muted',
  },
});
