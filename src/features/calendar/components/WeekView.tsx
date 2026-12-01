import { addDays, format, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/core/lib/utils';
import type { CalendarOccurrence } from '@/features/calendar/types';

const hours = Array.from({ length: 16 }, (_, i) => i + 6); // 06:00 - 21:00

interface Props {
  weekStart: Date;
  occurrences: CalendarOccurrence[];
  onSlotClick: (date: string, time: string) => void;
  onEventClick: (occ: CalendarOccurrence) => void;
}

export function WeekView({ weekStart, occurrences, onSlotClick, onEventClick }: Props) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <div className="space-y-2">
      <p className="text-[11px] text-muted sm:hidden">Desliza horizontalmente para ver toda la semana.</p>
      <div className="glass-panel overflow-auto" role="region" aria-label="Vista semanal, desliza horizontalmente" tabIndex={0}>
        <div className="min-w-[760px]">
        <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-border/15 sticky top-0 bg-bg-elev/70 backdrop-blur-md z-10">
          <div />
          {days.map((d) => {
            const today = isSameDay(d, new Date());
            return (
              <div key={d.toISOString()} className={cn('px-2 py-2 text-center border-l border-border/10', today && 'bg-primary/10')}>
                <div className="text-[11px] text-muted uppercase">{format(d, 'EEE', { locale: es })}</div>
                <div className={cn('font-display text-sm', today && 'text-primary')}>{format(d, 'd')}</div>
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-[56px_repeat(7,1fr)]">
          {hours.map((h) => (
            <div key={`row-${h}`} className="contents">
              <div className="h-14 border-b border-border/10 px-1 py-1 text-[10px] text-muted text-right pr-2">{String(h).padStart(2, '0')}:00</div>
              {days.map((d) => {
                const dateStr = format(d, 'yyyy-MM-dd');
                const timeStr = `${String(h).padStart(2, '0')}:00`;
                const slotOcc = occurrences.filter((o) => o.occurrenceDate === dateStr && o.startAt.getHours() === h);
                return (
                  <div key={`${dateStr}-${h}`} role="button" tabIndex={0}
                    aria-label={`Nuevo evento el ${dateStr} a las ${timeStr}`}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSlotClick(dateStr, timeStr); } }}
                    className="relative h-14 cursor-pointer border-b border-l border-border/10 p-0.5 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                    onClick={() => onSlotClick(dateStr, timeStr)}>
                    {slotOcc.slice(0, 2).map((o) => (
                      <button key={`${o.kind}-${o.id}-${o.occurrenceDate}-${o.startAt.getTime()}`} type="button"
                        onClick={(e) => { e.stopPropagation(); onEventClick(o); }}
                        title={`${o.title} · ${format(o.startAt, 'HH:mm')}`}
                        className="mb-0.5 block w-full truncate rounded px-1 py-0.5 text-[10px] text-left font-medium"
                        style={{ backgroundColor: `${o.color}33`, color: o.color, borderLeft: `2px solid ${o.color}` }}>
                        {o.kind === 'task' ? '✓ ' : o.kind === 'routine' ? '↻ ' : ''}{o.title}
                      </button>
                    ))}
                    {slotOcc.length > 2 && <div className="text-[10px] text-muted px-1">+{slotOcc.length - 2}</div>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
    </div>
  );
}
