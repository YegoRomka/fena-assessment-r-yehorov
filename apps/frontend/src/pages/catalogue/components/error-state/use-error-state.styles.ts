import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col items-start gap-3 rounded-2xl bg-danger-soft p-6',
    title: 'font-semibold text-danger-soft-foreground',
    message: 'text-sm text-danger-soft-foreground',
  },
});
