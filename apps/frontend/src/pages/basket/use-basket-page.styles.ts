import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'page-container flex flex-col gap-4 py-8 lg:py-12',
    title: 'text-section font-bold text-heading',
    description: 'text-muted',
  },
});
