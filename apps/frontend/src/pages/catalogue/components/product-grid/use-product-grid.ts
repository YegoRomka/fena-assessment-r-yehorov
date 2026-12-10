import { useWindowVirtualizer } from '@tanstack/react-virtual';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

import type { LoadMoreState, ProductCardView } from '../../catalogue.types.ts';
import { toRows } from '../../helpers/to-rows.ts';

const MEDIUM_SCREEN_QUERY = '(min-width: 48rem)';
const LARGE_SCREEN_QUERY = '(min-width: 64rem)';
const ESTIMATED_ROW_HEIGHT = 360;
const OVERSCAN_ROWS = 2;
const LOAD_MORE_THRESHOLD_ROWS = 2;

function subscribeToScreen(onChange: () => void) {
  const queries = [MEDIUM_SCREEN_QUERY, LARGE_SCREEN_QUERY].map((query) => window.matchMedia(query));

  queries.forEach((query) => query.addEventListener('change', onChange));

  return () => queries.forEach((query) => query.removeEventListener('change', onChange));
}

function getColumnCount() {
  if (window.matchMedia(LARGE_SCREEN_QUERY).matches) {
    return 4;
  }

  return window.matchMedia(MEDIUM_SCREEN_QUERY).matches ? 3 : 2;
}

export function useProductGrid(cards: ProductCardView[], loadMore: LoadMoreState) {
  const listRef = useRef<HTMLDivElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);
  const columnCount = useSyncExternalStore(subscribeToScreen, getColumnCount);
  const rows = toRows(cards, columnCount);

  useLayoutEffect(() => {
    const measureScrollMargin = () => {
      const list = listRef.current;

      if (list) {
        setScrollMargin(list.getBoundingClientRect().top + window.scrollY);
      }
    };

    measureScrollMargin();
    window.addEventListener('resize', measureScrollMargin);

    return () => window.removeEventListener('resize', measureScrollMargin);
  }, []);

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    overscan: OVERSCAN_ROWS,
    scrollMargin,
  });

  const virtualRows = virtualizer.getVirtualItems();
  const lastVisibleRow = virtualRows.at(-1)?.index ?? -1;
  const { hasMore, isLoading, isError, onLoad } = loadMore;

  useEffect(() => {
    if (hasMore && !isLoading && !isError && lastVisibleRow >= rows.length - LOAD_MORE_THRESHOLD_ROWS) {
      onLoad();
    }
  }, [hasMore, isLoading, isError, lastVisibleRow, rows.length, onLoad]);

  return {
    listRef,
    totalHeight: virtualizer.getTotalSize(),
    rows: virtualRows.map((row) => ({
      key: row.key,
      index: row.index,
      offset: row.start - scrollMargin,
      cards: rows[row.index] ?? [],
    })),
    measureRow: virtualizer.measureElement,
  };
}
