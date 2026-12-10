import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'relative aspect-square overflow-hidden rounded-2xl bg-tile-1',
    image: 'size-full object-cover',
    badge: 'absolute top-4 left-4 rounded-full bg-disabled px-3 py-1 text-sm font-semibold text-disabled-foreground',
  },
  variants: {
    isAvailable: {
      false: { image: 'opacity-60' },
    },
  },
});
