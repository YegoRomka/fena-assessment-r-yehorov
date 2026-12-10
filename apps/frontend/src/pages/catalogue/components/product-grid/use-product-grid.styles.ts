import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'grid grid-cols-2 gap-3 transition-opacity md:grid-cols-3 md:gap-5 lg:grid-cols-4 lg:gap-6',
    item: 'flex',
  },
  variants: {
    isFetching: {
      true: { root: 'opacity-70' },
    },
  },
});
