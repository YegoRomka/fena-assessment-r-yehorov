import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    card: 'flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3',
    image: 'aspect-square w-full rounded-xl',
    category: 'h-3 w-1/3 rounded-full',
    name: 'h-4 w-2/3 rounded-full',
    price: 'h-5 w-1/4 rounded-full',
  },
});
