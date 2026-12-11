import { generatePath } from 'react-router';

import { PATHS } from '../paths.ts';

export function toOrderPath(orderId: string): string {
  return generatePath(PATHS.order, { orderId });
}
