import { ORDER_COUNT_POLL_MS } from '../app-layout.constants.ts';

export function toUnpaidCountPollInterval(count: number | undefined): number | false {
  return count !== undefined && count > 0 ? ORDER_COUNT_POLL_MS : false;
}
