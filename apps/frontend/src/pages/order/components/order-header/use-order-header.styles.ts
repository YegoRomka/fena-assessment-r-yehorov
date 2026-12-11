import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-2',
    titleRow: 'flex flex-wrap items-center gap-3',
    title: 'text-3xl font-bold text-heading md:text-section',
    number: 'align-baseline',
    meta: 'text-sm text-muted',
    countdown: 'text-sm font-semibold text-warning tabular-nums',
  },
});
