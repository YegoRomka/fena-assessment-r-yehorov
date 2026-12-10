import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-12',
    lines: 'flex flex-col gap-4',
    line: 'h-28 w-full rounded-2xl',
    summary: 'h-80 w-full rounded-2xl',
  },
});
