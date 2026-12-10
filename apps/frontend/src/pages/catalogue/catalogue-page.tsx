import { useTranslation } from 'react-i18next';

import { PRODUCTS_SECTION_ID } from './catalogue.constants.ts';
import { CatalogueHero } from './components/catalogue-hero/catalogue-hero.tsx';
import { ProductResults } from './components/product-results/product-results.tsx';
import { SearchBar } from './components/search-bar/search-bar.tsx';
import { useStyles } from './use-catalogue-page.styles.ts';
import { useCataloguePage } from './use-catalogue-page.ts';

export function CataloguePage() {
  const { t } = useTranslation();
  const page = useCataloguePage();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <CatalogueHero onShopNow={page.onShopNow} />
      <section id={PRODUCTS_SECTION_ID} className={styles.section()}>
        <h2 className={styles.title()}>{t('catalogue.title')}</h2>
        <SearchBar search={page.search} categoryFilter={page.categoryFilter} />
        <ProductResults {...page.results} />
      </section>
    </div>
  );
}
