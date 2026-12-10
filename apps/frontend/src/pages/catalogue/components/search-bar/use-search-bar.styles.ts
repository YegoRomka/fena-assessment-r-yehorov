import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'sticky top-header z-30 flex flex-col gap-3 border-b border-border bg-background py-3 lg:top-header-desktop lg:flex-row-reverse lg:items-center lg:justify-between',
    search: 'lg:max-w-sm',
  },
});
