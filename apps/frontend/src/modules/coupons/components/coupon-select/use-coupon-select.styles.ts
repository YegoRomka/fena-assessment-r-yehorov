import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-2',
    hint: 'text-sm text-muted',
    error: 'text-sm text-danger',
  },
});
