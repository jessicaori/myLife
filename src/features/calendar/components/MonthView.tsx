import { format, isSameDay, isSameMonth } from 'date-fns';
import { buildMonthGrid } from '@/features/calendar/lib/recurrence';
import { cn } from '@/core/lib/utils';
import type { CalendarOccurrence } from '@/features/calendar/types';

interface Props {
  anchor: Date;
  occurrences: CalendarOccurrence[];
  onDayClick: (date: string) => void;
  onEventClick: (occ: CalendarOccurrence) => void;
}

export function MonthView({ anchor, occurrences, onDayClick, onEventClick }: Props) {
  const days = buildMonthGrid(anchor);
  const weekLabels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  return (
    <div className="glass-panel p-3">
      <p className="mb-2 text-[11px] text-muted sm:hidden">Desliza horizontalmente para ver el mes completo.</p>
      <div className="overflow-x-auto" role="region" aria-label="Calendario mensual, desliza horizontalmente" tabIndex={0}>
        <div className="min-w-[560px]">
          <div className="grid grid-cols-7 gap-1 mb-1">
            {weekLabels.map((d) => <div key={d} className="py-1 text-center text-[11px] text-muted">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const dateStr = format(d, 'yyyy-MM-dd');
              const dayOcc = occurrences.filter((o) => o.occurrenceDate === dateStr);
              const inMonth = isSameMonth(d, anchor);
              const today = isSameDay(d, new Date());
              return (
                <div key={dateStr}
                  role="button"
                  tabIndex={0}
                  aria-label={`${dateStr}, ${dayOcc.length} elementos`}
                  onClick={() => onDayClick(dateStr)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onDayClick(dateStr); } }}
                  className={cn('min-h-[92px] cursor-pointer rounded-xl border border-border/10 p-1.5 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50', !inMonth && 'opacity-40', today && 'bg-primary/10 border-primary/30')}>
                  <div className={cn('mb-1 text-xs font-medium', today && 'text-primary')}>{format(d, 'd')}</div>
                  <div className="space-y-0.5">
                    {dayOcc.slice(0, 3).map((o) => (
                      <button key={`${o.kind}-${o.id}-${o.startAt.getTime()}`} type="button"
                        onClick={(e) => { e.stopPropagation(); onEventClick(o); }}
                        title={`${o.title} · ${format(o.startAt, 'HH:mm')}`}
                        className="block w-full truncate rounded px-1 text-[10px] text-left" style={{ backgroundColor: `${o.color}30`, color: o.color }}>
                        {o.kind === 'task' ? '✓' : o.kind === 'routine' ? '↻' : '•'} {o.title}
                      </button>
                    ))}
                    {dayOcc.length > 3 && <div className="px-1 text-[10px] text-muted">+{dayOcc.length - 3}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
