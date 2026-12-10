import { toScrollBehavior } from '#common/helpers/to-scroll-behavior.ts';

export function scrollToSection(id: string, { isSmooth = false, onlyBack = true } = {}) {
  const section = document.getElementById(id);

  if (!section || (onlyBack && section.getBoundingClientRect().top >= 0)) {
    return;
  }

  const behavior = isSmooth ? toScrollBehavior() : 'auto';

  section.scrollIntoView({ block: 'start', behavior });
}
