import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-3',
    title: 'text-lg font-bold text-heading',
    description: 'text-sm text-muted',
    list: 'flex flex-col gap-2',
  },
});
