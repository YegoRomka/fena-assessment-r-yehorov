import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'page-container flex max-w-lg flex-col gap-6 py-8 lg:py-16',
    card: 'flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6 lg:p-8',
    title: 'text-section font-bold text-heading',
    description: 'text-sm text-muted',
  },
});
