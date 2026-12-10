import { useTranslation } from 'react-i18next';

import { CurrencyIcon, GlobeIcon } from '#ui/icons/icons.tsx';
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
        icon={<GlobeIcon className={styles.icon()} />}
        options={region.countryOptions}
        value={region.country}
        onChange={region.handleCountryChange}
        className={styles.select()}
      />
      <Select
        label={t('region.currency')}
        isLabelHidden
        icon={<CurrencyIcon className={styles.icon()} />}
        options={region.currencyOptions}
        value={region.currency}
        onChange={region.handleCurrencyChange}
        className={styles.select()}
      />
    </div>
  );
}
