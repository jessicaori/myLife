import { Outlet } from 'react-router-dom';
import { BottomNav } from './BottomNav';

export function AppLayout() {
  return (
    <div className="min-h-screen px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6">
      <div className="pointer-events-none fixed -left-24 top-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none fixed -right-20 top-1/3 h-72 w-72 rounded-full bg-secondary/10 blur-3xl" />
      <div className="pointer-events-none fixed bottom-24 left-1/3 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
      <main className="relative mx-auto w-full max-w-xl">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
