import { FAILURE_REASON_KEYS } from '../payments.constants.ts';
import type { FailureReasonKey } from '../payments.types.ts';

export function toFailureReasonKey(failureReason: string | null): FailureReasonKey | null {
  if (failureReason === null) {
    return null;
  }

  return FAILURE_REASON_KEYS.find((key) => key === failureReason) ?? 'other';
}
