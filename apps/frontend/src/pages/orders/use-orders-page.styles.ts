import { tv } from '#common/styles/tv.ts';
import { buttonVariants } from '#ui/button/button.ts';

export const useStyles = tv({
  slots: {
    root: 'page-container flex flex-col gap-6 py-6 lg:gap-8 lg:py-10',
    title: 'text-section font-bold text-heading',
    section: 'flex flex-col gap-4',
    sectionTitle: 'text-lg font-bold text-heading',
    placeholders: 'grid gap-4 md:grid-cols-2',
    primaryLink: buttonVariants({ variant: 'primary' }),
  },
});
