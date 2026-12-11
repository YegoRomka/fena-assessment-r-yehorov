import type { ErrorCode } from '@orders/shared';

import type { SelectOption } from '#ui/select/select.tsx';

export interface CouponSelectState {
  value: string;
  options: SelectOption<string>[];
  hasCoupons: boolean;
  isDisabled?: boolean;
  errorCode: ErrorCode | null;
  onChange: (value: string) => void;
}
