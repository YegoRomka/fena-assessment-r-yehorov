import { useTranslation } from 'react-i18next';

import { Select } from '#ui/select/select.tsx';

import type { CouponSelectState } from '../../coupons.types.ts';
import { useStyles } from './use-coupon-select.styles.ts';

export function CouponSelect({ value, options, hasCoupons, isDisabled, errorCode, onChange }: CouponSelectState) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <Select label={t('coupon.label')} options={options} value={value} isDisabled={isDisabled} onChange={onChange} />
      {!hasCoupons && <p className={styles.hint()}>{t('coupon.empty')}</p>}
      {errorCode && (
        <p role="alert" className={styles.error()}>
          {t(errorCode, { ns: 'errors' })}
        </p>
      )}
    </div>
  );
}
