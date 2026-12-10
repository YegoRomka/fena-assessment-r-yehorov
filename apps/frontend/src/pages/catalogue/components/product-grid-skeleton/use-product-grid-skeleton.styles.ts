import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4 lg:gap-6',
    card: 'flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3',
    image: 'aspect-square w-full rounded-xl',
    category: 'h-3 w-1/3 rounded-full',
    name: 'h-4 w-2/3 rounded-full',
    price: 'h-5 w-1/4 rounded-full',
  },
});
