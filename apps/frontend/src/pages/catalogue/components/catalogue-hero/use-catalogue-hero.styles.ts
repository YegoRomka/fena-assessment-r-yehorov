import { tv } from '#common/styles/tv.ts';

export const useStyles = tv({
  slots: {
    root: 'lg:page-container lg:pt-6',
    banner: 'relative isolate flex h-112 flex-col justify-end overflow-hidden lg:h-134 lg:rounded-banner',
    image: 'absolute inset-0 -z-10 size-full object-cover object-[70%_center]',
    overlay:
      'absolute inset-0 -z-10 bg-linear-to-t from-media-overlay/80 via-media-overlay/30 to-transparent lg:bg-linear-to-r lg:from-media-overlay/70 lg:via-media-overlay/20',
  },
});
