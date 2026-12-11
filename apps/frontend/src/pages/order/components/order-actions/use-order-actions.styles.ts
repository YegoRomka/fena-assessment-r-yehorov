import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'flex flex-col gap-3',
    button: 'w-full',
    outlineButton:
      'w-full [--button-bg-hover:var(--surface)] [--button-bg-pressed:var(--surface-tertiary)] [--button-bg:var(--surface)] hover:border-[var(--field-border-hover)]',
    destructiveButton:
      'w-full border-danger [--button-bg-hover:var(--danger-soft)] [--button-bg-pressed:var(--danger-soft)] [--button-bg:var(--surface)] [--button-fg:var(--danger)]',
    secondary: 'mt-2 flex flex-col gap-3 border-t border-border pt-5',
    note: 'text-sm text-muted',
    error: 'text-sm text-danger',
  },
});
