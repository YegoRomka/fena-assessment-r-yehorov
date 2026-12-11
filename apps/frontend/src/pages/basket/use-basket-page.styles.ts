import { tv } from '#common/styles/tv.ts';
import { buttonVariants } from '#ui/button/button.ts';

export const useStyles = tv({
  slots: {
    root: 'page-container flex flex-col gap-6 py-6 lg:gap-8 lg:py-10',
    title: 'text-section font-bold text-heading',
    shopLink: buttonVariants({ variant: 'primary' }),
    layout: 'grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-12',
  },
});
