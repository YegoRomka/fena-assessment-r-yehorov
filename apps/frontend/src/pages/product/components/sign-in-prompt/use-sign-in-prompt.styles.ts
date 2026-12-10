import { tv } from '#common/styles/tv.ts';
import { buttonVariants } from '#ui/button/button.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col items-start gap-3 rounded-2xl bg-surface-secondary p-5',
    text: 'text-sm text-muted',
    link: buttonVariants({ variant: 'primary' }),
  },
});
