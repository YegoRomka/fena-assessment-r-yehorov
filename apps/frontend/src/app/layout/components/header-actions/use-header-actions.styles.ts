import { tv } from '#common/styles/tv.ts';
import { buttonVariants } from '#ui/button/button.ts';

export const useStyles = tv({
  slots: {
    root: 'ml-auto flex items-center gap-2 lg:gap-3',
    basketLink: [buttonVariants({ variant: 'secondary' }), 'hidden lg:inline-flex'],
    signInLink: buttonVariants({ variant: 'secondary', isIconOnly: true }),
  },
});
