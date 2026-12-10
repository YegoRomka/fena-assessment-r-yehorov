import { tv } from '#common/styles/tv.ts';
import { buttonVariants } from '#ui/button/button.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col items-start gap-3 rounded-2xl p-6',
    title: 'text-lg font-bold',
    description: 'text-sm',
    link: buttonVariants({ variant: 'primary' }),
  },
  variants: {
    tone: {
      neutral: { root: 'bg-surface-secondary', title: 'text-heading', description: 'text-muted' },
      danger: {
        root: 'bg-danger-soft',
        title: 'text-danger-soft-foreground',
        description: 'text-danger-soft-foreground',
      },
    },
  },
  defaultVariants: {
    tone: 'neutral',
  },
});
