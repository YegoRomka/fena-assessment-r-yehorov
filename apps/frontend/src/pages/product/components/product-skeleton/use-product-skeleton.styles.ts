import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'grid gap-8 lg:grid-cols-2 lg:gap-12',
    image: 'aspect-square w-full rounded-2xl',
    details: 'flex flex-col gap-4',
    category: 'h-4 w-24 rounded-full',
    name: 'h-9 w-3/4 rounded-full',
    description: 'h-4 w-2/3 rounded-full',
    price: 'h-8 w-32 rounded-full',
  },
});
