import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'text-sm',
  },
  variants: {
    status: {
      available: { root: 'text-muted' },
      short: { root: 'text-danger' },
      out: { root: 'text-danger' },
    },
  },
});
