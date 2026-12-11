import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'page-container flex flex-col gap-6 py-6 lg:gap-8 lg:py-10',
    back: 'inline-flex items-center gap-2 self-start text-sm font-semibold text-heading hover:underline',
    layout: 'grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-12',
    main: 'flex min-w-0 flex-col gap-8',
  },
});
