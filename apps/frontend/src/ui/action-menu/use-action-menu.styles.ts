import { tv } from '#common/styles/tv.ts';
import { buttonVariants } from '#ui/button/button.ts';

export const useStyles = tv({
  slots: {
    trigger: [buttonVariants({ variant: 'secondary', isIconOnly: true }), 'inline-flex'],
    popover: 'min-w-60',
  },
});
