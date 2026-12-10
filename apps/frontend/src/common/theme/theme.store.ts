import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { DEFAULT_THEME, THEMES, type Theme } from './themes.ts';

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: DEFAULT_THEME,
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'theme',
      merge: (persisted, current) => {
        const theme = (persisted as Partial<ThemeState> | undefined)?.theme;

        return { ...current, theme: theme && THEMES.includes(theme) ? theme : DEFAULT_THEME };
      },
    },
  ),
);
