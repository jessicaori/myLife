import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'dark' | 'light';

interface UIState {
  theme: ThemeMode;
  reduceEffects: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setReduceEffects: (value: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      reduceEffects: false,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === 'dark' ? 'light' : 'dark' }),
      setReduceEffects: (value) => set({ reduceEffects: value }),
    }),
    {
      name: 'my-life-ui',
      partialize: (state) => ({ theme: state.theme, reduceEffects: state.reduceEffects }),
    },
  ),
);
