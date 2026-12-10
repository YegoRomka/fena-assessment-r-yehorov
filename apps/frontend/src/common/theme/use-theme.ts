import { useEffect } from 'react';

import { useThemeStore } from './theme.store.ts';

export function useTheme(): void {
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
}
