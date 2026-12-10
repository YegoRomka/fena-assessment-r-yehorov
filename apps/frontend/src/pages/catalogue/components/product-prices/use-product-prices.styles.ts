import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'mt-auto flex flex-wrap items-baseline gap-x-2 pt-3',
    mainPrice: 'text-lg font-bold text-foreground',
    otherPrice: 'text-sm text-muted',
  },
});
