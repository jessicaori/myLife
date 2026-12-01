import { RouterProvider } from 'react-router-dom';
import { useThemeSync } from '@/core/hooks/useThemeSync';
import { router } from './router';

export function App() {
  useThemeSync();
  return <RouterProvider router={router} />;
}
