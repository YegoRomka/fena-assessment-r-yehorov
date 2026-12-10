import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-wrap items-baseline gap-x-2',
    mainPrice: 'font-bold text-foreground',
    otherPrice: 'text-muted',
  },
  variants: {
    size: {
      md: { mainPrice: 'text-lg', otherPrice: 'text-sm' },
      lg: { mainPrice: 'text-3xl', otherPrice: 'text-base' },
    },
  },
  defaultVariants: {
    size: 'md',
  },
});
