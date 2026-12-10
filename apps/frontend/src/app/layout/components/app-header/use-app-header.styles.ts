import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'sticky top-0 z-40 border-b border-border bg-surface',
    container: 'page-container flex h-header items-center gap-4 lg:h-header-desktop lg:gap-8',
    brand: 'min-w-0 truncate font-serif text-lg font-bold text-heading lg:text-xl',
  },
});
