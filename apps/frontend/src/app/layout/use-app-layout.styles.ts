import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex min-h-dvh flex-col',
    main: 'flex flex-1 flex-col',
  },
  variants: {
    hasTabBar: {
      true: { root: 'pb-tab-bar lg:pb-0' },
    },
  },
});
