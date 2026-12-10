import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-5',
    controls: 'flex items-end gap-3',
    quantity: 'w-36 shrink-0',
    button: 'flex-1',
    hint: 'text-sm text-muted',
  },
});
