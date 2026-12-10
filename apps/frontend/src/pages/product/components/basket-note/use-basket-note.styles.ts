import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-4 text-sm text-muted scroll-mb-[calc(var(--spacing-tab-bar)+env(safe-area-inset-bottom)+2rem)] lg:scroll-mb-12',
    link: 'font-semibold text-link underline',
  },
});
