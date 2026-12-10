import { useTranslation } from 'react-i18next';

import { Button } from '#ui/button/button.ts';

import { useCataloguePage } from './use-catalogue-page.ts';

export function CataloguePage() {
  const { t } = useTranslation();
  const { apiStatusKey } = useCataloguePage();

  return (
    <div className="page-container flex flex-col gap-6 py-8 lg:py-12">
      <p className="text-eyebrow font-bold tracking-widest text-heading uppercase">{t('navigation.shop')}</p>
      <h1 className="text-hero-mobile font-bold text-heading md:text-hero">{t('appName')}</h1>
      <p className="text-muted">{t(apiStatusKey)}</p>
      <div className="flex gap-3">
        <Button>{t('navigation.basket')}</Button>
        <Button variant="secondary">{t('navigation.orders')}</Button>
      </div>
    </div>
  );
}
