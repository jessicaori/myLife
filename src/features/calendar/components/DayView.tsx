import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { CalendarOccurrence } from '@/features/calendar/types';

const hours = Array.from({ length: 17 }, (_, i) => i + 6);

interface Props {
  day: Date;
  occurrences: CalendarOccurrence[];
  onSlotClick: (date: string, time: string) => void;
  onEventClick: (occ: CalendarOccurrence) => void;
}

export function DayView({ day, occurrences, onSlotClick, onEventClick }: Props) {
  const dateStr = format(day, 'yyyy-MM-dd');
  const dayOcc = occurrences.filter((o) => o.occurrenceDate === dateStr).sort((a, b) => a.startAt.getTime() - b.startAt.getTime());

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4">
        <div className="font-display text-lg capitalize">{format(day, "EEEE d 'de' MMMM", { locale: es })}</div>
        <div className="text-sm text-muted">{dayOcc.length} elementos</div>
      </div>
      <div className="glass-panel overflow-x-auto" role="region" aria-label="Vista diaria" tabIndex={0}>
        {hours.map((h) => {
          const timeStr = `${String(h).padStart(2, '0')}:00`;
          const slotOcc = dayOcc.filter((o) => o.startAt.getHours() === h);
          return (
            <div key={h} className="grid grid-cols-[64px_1fr] border-b border-border/10 min-h-[56px]">
              <div className="px-2 py-2 text-xs text-muted text-right">{timeStr}</div>
              <div role="button" tabIndex={0} aria-label={`Nuevo evento a las ${timeStr}`}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSlotClick(dateStr, timeStr); } }}
                className="min-w-0 cursor-pointer border-l border-border/10 p-1 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                onClick={() => onSlotClick(dateStr, timeStr)}>
                {slotOcc.map((o) => (
                  <button key={`${o.kind}-${o.id}-${o.startAt.getTime()}`} type="button"
                    onClick={(e) => { e.stopPropagation(); onEventClick(o); }}
                    title={`${o.title} · ${format(o.startAt, 'HH:mm')}`}
                    className="mb-1 block w-full rounded-lg px-2 py-1 text-left text-sm"
                    style={{ backgroundColor: `${o.color}22`, borderLeft: `3px solid ${o.color}` }}>
                    <div className="break-words font-medium" style={{ color: o.color }}>{o.kind === 'task' ? '✓ ' : o.kind === 'routine' ? '↻ ' : ''}{o.title}</div>
                    <div className="text-[11px] text-muted">{format(o.startAt, 'HH:mm')} - {format(o.endAt, 'HH:mm')}</div>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
