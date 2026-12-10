import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col items-start gap-6 p-6 lg:h-full lg:justify-center lg:p-12',
    title: 'max-w-2xl font-bold text-hero-mobile text-highlight lg:text-hero',
    titleAccent: 'block font-serif font-normal text-hero-accent-mobile italic lg:text-hero-accent',
    cta: 'rounded-full bg-highlight px-8 py-4 text-lg font-semibold text-highlight-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
  },
});
