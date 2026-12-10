import { createTV } from 'tailwind-variants/config';

export const tv = createTV({
  twMergeConfig: {
    extend: {
      theme: {
        text: ['eyebrow', 'section', 'section-accent', 'hero', 'hero-mobile', 'hero-accent', 'hero-accent-mobile'],
        radius: ['banner'],
        spacing: ['header', 'header-desktop', 'tab-bar'],
        container: ['page', 'viewport-min'],
      },
    },
  },
});
