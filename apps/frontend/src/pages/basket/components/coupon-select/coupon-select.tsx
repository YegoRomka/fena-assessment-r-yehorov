import { useTranslation } from 'react-i18next';

import { Select } from '#ui/select/select.tsx';

import type { CouponState } from '../../basket.types.ts';
import { useStyles } from './use-coupon-select.styles.ts';

export function CouponSelect({ value, options, hasCoupons, errorCode, onChange }: CouponState) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <Select label={t('basket.coupon.label')} options={options} value={value} onChange={onChange} />
      {!hasCoupons && <p className={styles.hint()}>{t('basket.coupon.empty')}</p>}
      {errorCode && (
        <p role="alert" className={styles.error()}>
          {t(errorCode, { ns: 'errors' })}
        </p>
      )}
    </div>
  );
}
