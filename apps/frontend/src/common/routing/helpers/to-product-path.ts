import { generatePath } from 'react-router';

import { PATHS } from '../paths.ts';

export function toProductPath(productId: string): string {
  return generatePath(PATHS.product, { productId });
}
