import { useTranslation } from 'react-i18next';

import type { Country, Currency } from '#common/api/api-types.ts';
import { Chip } from '#ui/chip/chip.tsx';
import { CurrencyIcon, GlobeIcon } from '#ui/icons/icons.tsx';

import { useStyles } from './use-customer-region.styles.ts';

interface CustomerRegionProps {
  country: Country;
  currency: Currency;
}

export function CustomerRegion({ country, currency }: CustomerRegionProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <Chip description={t('region.country')} label={country} icon={<GlobeIcon className={styles.icon()} />} />
      <Chip description={t('region.currency')} label={currency} icon={<CurrencyIcon className={styles.icon()} />} />
    </div>
  );
}
