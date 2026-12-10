import { useTranslation } from 'react-i18next';

import { Select } from '#ui/select/select.tsx';

import { useStyles } from './use-guest-region-select.styles.ts';
import { useGuestRegionSelect } from './use-guest-region-select.ts';

export function GuestRegionSelect() {
  const { t } = useTranslation();
  const region = useGuestRegionSelect();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <Select
        label={t('region.country')}
        isLabelHidden
        options={region.countryOptions}
        value={region.country}
        onChange={region.handleCountryChange}
        className={styles.select()}
      />
      <Select
        label={t('region.currency')}
        isLabelHidden
        options={region.currencyOptions}
        value={region.currency}
        onChange={region.handleCurrencyChange}
        className={styles.select()}
      />
    </div>
  );
}
