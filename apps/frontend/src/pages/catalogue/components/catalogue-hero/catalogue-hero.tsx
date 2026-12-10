import { HeroContent } from '../hero-content/hero-content.tsx';
import { useStyles } from './use-catalogue-hero.styles.ts';

export function CatalogueHero() {
  const styles = useStyles();

  return (
    <section className={styles.root()}>
      <div className={styles.banner()}>
        <img src="/images/banners/home.jpg" alt="" className={styles.image()} />
        <div className={styles.overlay()} />
        <HeroContent />
      </div>
    </section>
  );
}
