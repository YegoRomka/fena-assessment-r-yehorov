import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'relative flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-shadow has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-focus has-[a:hover]:shadow-md',
    media: 'relative aspect-square bg-tile-1',
    image: 'size-full object-cover',
    badge: 'absolute top-3 left-3 rounded-full bg-disabled px-3 py-1 text-xs font-semibold text-disabled-foreground',
    body: 'flex flex-1 flex-col gap-1 p-3 lg:p-4',
    category: 'text-xs text-muted',
    name: 'font-semibold text-heading lg:text-lg',
    link: 'outline-none after:absolute after:inset-0',
    description: 'line-clamp-2 text-sm text-muted',
    prices: 'mt-auto pt-3',
  },
  variants: {
    isAvailable: {
      false: { image: 'opacity-60' },
    },
  },
});
