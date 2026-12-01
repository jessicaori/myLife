import { useEffect } from 'react';
import { useUIStore } from '@/core/store/uiStore';

export function useThemeSync(): void {
  const theme = useUIStore((s) => s.theme);
  const reduceEffects = useUIStore((s) => s.reduceEffects);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.reduceEffects = String(reduceEffects);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0b1020' : '#e0f2fe');
    }
  }, [theme, reduceEffects]);
}
