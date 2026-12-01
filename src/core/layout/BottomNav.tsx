import { NavLink } from 'react-router-dom';
import { CalendarDays, CheckSquare, Settings, Wallet } from 'lucide-react';
import { cn } from '@/core/lib/utils';

const items = [
  { to: '/finance', label: 'Finanzas', icon: Wallet },
  { to: '/calendar', label: 'Calendario', icon: CalendarDays },
  { to: '/tasks', label: 'Tareas', icon: CheckSquare },
  { to: '/settings', label: 'Ajustes', icon: Settings },
];

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2">
      <div className="glass-panel-strong mx-auto grid max-w-xl grid-cols-4 gap-1 p-1.5">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-medium transition',
                isActive
                  ? 'bg-primary/15 text-primary shadow-glow'
                  : 'text-muted hover:bg-white/5 hover:text-text',
              )
            }
          >
            <Icon size={20} strokeWidth={2.2} />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
