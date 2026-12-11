import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-6',
    title: 'h-9 w-64 rounded-full',
    layout: 'grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-12',
    items: 'h-64 w-full rounded-2xl',
    summary: 'h-96 w-full rounded-2xl',
  },
});
