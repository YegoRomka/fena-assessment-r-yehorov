import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-8 pb-12 lg:gap-10',
    section: 'page-container flex scroll-mt-header flex-col gap-6 lg:scroll-mt-header-desktop',
    title: 'text-section font-bold text-heading',
  },
});
