export function scrollToSection(id: string) {
  const section = document.getElementById(id);

  if (section && section.getBoundingClientRect().top < 0) {
    section.scrollIntoView({ block: 'start' });
  }
}
