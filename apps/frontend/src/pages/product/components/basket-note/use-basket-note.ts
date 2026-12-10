import { useEffect, useRef } from 'react';

import { toScrollBehavior } from '#common/helpers/to-scroll-behavior.ts';

export function useBasketNote(addCount: number) {
  const noteRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (addCount > 0) {
      noteRef.current?.scrollIntoView({ block: 'nearest', behavior: toScrollBehavior() });
    }
  }, [addCount]);

  return { noteRef };
}
