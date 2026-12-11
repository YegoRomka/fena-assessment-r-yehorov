import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs leading-none font-bold text-accent-foreground tabular-nums',
    label: 'sr-only',
  },
  variants: {
    placement: {
      inline: {},
      corner: { root: 'absolute -top-1 right-1 ring-2 ring-surface' },
    },
  },
  defaultVariants: {
    placement: 'inline',
  },
});
