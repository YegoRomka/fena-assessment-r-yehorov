import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'relative z-10 h-auto min-w-0 gap-1.5 rounded-lg py-0.5 pr-1.5 pl-1 text-inherit tabular-nums [font:inherit] md:h-auto',
    icon: 'size-[0.85em] shrink-0 text-muted',
    status: 'sr-only',
  },
  variants: {
    isCopied: { true: { icon: 'text-success' } },
  },
});
