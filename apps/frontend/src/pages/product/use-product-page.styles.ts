import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'page-container flex flex-col gap-6 py-6 lg:gap-8 lg:py-10',
    back: 'inline-flex items-center gap-2 self-start text-sm font-semibold text-heading hover:underline',
    layout: 'grid gap-8 lg:grid-cols-2 lg:gap-12',
    details: 'flex flex-col gap-8 lg:py-4',
  },
});
