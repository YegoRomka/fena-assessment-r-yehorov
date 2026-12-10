import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'relative w-full transition-opacity',
    row: 'absolute top-0 left-0 grid w-full grid-cols-2 gap-3 pb-3 md:grid-cols-3 md:gap-5 md:pb-5 lg:grid-cols-4 lg:gap-6 lg:pb-6',
    item: 'flex',
  },
  variants: {
    isRefreshing: {
      true: { root: 'opacity-70' },
    },
  },
});
