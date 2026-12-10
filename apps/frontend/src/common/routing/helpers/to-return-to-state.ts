import type { Location } from 'react-router';

import type { ReturnToState } from '../routing.types.ts';

export function toReturnToState({ pathname, search }: Pick<Location, 'pathname' | 'search'>): ReturnToState {
  return { returnTo: `${pathname}${search}` };
}
