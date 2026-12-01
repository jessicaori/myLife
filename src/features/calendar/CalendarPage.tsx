import { useMemo, useState } from 'react';
import { addDays, addMonths, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '@/core/ui/GlassCard';
import { Button } from '@/core/ui/Button';
import { LoadingScreen } from '@/core/ui/LoadingScreen';
import { useCalendarEvents, useCalendarTasks, useEventExceptions, useRoutines } from './hooks/useCalendarData';
import { expandEventsInRange, expandRoutinesInRange, startOfWeekMonday, taskToCalendarOccurrences } from './lib/recurrence';
import type { CalendarOccurrence, CalendarView } from './types';
import { WeekView } from './components/WeekView';
import { DayView } from './components/DayView';
import { MonthView } from './components/MonthView';
import { EventFormModal } from './components/EventFormModal';
import { RoutineManager } from './components/RoutineManager';

function getRange(view: CalendarView, anchor: Date) {
  if (view === 'day') return { start: new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate(), 0, 0, 0), end: new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate(), 23, 59, 59) };
  if (view === 'week') { const s = startOfWeekMonday(anchor); return { start: s, end: addDays(s, 7) }; }
  const s = startOfWeek(startOfMonth(anchor), { weekStartsOn: 1 }); const e = endOfWeek(endOfMonth(anchor), { weekStartsOn: 1 }); return { start: s, end: e };
}

export function CalendarPage() {
  const [view, setView] = useState<CalendarView>('week');
  const [anchor, setAnchor] = useState(new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarOccurrence | null>(null);
  const [initialDate, setInitialDate] = useState<string>();
  const [initialTime, setInitialTime] = useState<string>();
  const navigate = useNavigate();

  const eventsQ = useCalendarEvents();
  const exceptionsQ = useEventExceptions();
  const routinesQ = useRoutines();
  const tasksQ = useCalendarTasks();

  const loading = eventsQ.isLoading || exceptionsQ.isLoading || routinesQ.isLoading || tasksQ.isLoading;
  const range = useMemo(() => getRange(view, anchor), [view, anchor]);

  const occurrences = useMemo(() => {
    const ev = expandEventsInRange(eventsQ.data ?? [], exceptionsQ.data ?? [], range.start, range.end);
    const rt = expandRoutinesInRange(routinesQ.data ?? [], range.start, range.end);
    const tk = taskToCalendarOccurrences(tasksQ.data ?? [], range.start, range.end);
    return [...ev, ...rt, ...tk].sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
  }, [eventsQ.data, exceptionsQ.data, routinesQ.data, tasksQ.data, range]);

  const nav = (delta: number) => {
    if (view === 'day') setAnchor((d) => addDays(d, delta));
    else if (view === 'week') setAnchor((d) => addDays(d, delta * 7));
    else setAnchor((d) => addMonths(d, delta));
  };

  const openNew = (date?: string, time?: string) => { setEditing(null); setInitialDate(date); setInitialTime(time); setModalOpen(true); };
  const openEdit = (occ: CalendarOccurrence) => {
    if (occ.kind === 'task') { navigate('/tasks'); return; }
    if (occ.kind === 'routine') return; // managed in routine panel
    setEditing(occ); setInitialDate(occ.occurrenceDate); setModalOpen(true);
  };

  if (loading) return <LoadingScreen message="Cargando calendario..." />;

  const title = view === 'day'
    ? format(anchor, "d 'de' MMMM yyyy", { locale: es })
    : view === 'week'
      ? `${format(range.start, 'd MMM', { locale: es })} - ${format(addDays(range.start, 6), 'd MMM yyyy', { locale: es })}`
      : format(anchor, 'MMMM yyyy', { locale: es });

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="glass-panel flex h-11 w-11 items-center justify-center text-primary shadow-glow"><CalendarDays size={22} /></div>
          <div>
            <h1 className="page-title">Calendario</h1>
            <p className="text-sm text-muted capitalize">{title}</p>
          </div>
        </div>
        <Button variant="ghost" className="!px-3" onClick={() => openNew(format(anchor, 'yyyy-MM-dd'), '09:00')}><Plus size={16} /> Evento</Button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1">
          {(['day', 'week', 'month'] as CalendarView[]).map((v) => (
            <button key={v} onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-xl text-sm font-medium border ${view === v ? 'bg-primary/20 border-primary/40 text-primary' : 'bg-white/5 border-border/15 text-muted'}`}>
              {v === 'day' ? 'Día' : v === 'week' ? 'Semana' : 'Mes'}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          <button className="btn-ghost !p-2" title="Anterior" aria-label="Anterior" onClick={() => nav(-1)}><ChevronLeft size={18} /></button>
          <button className="btn-ghost !px-3 !py-2 text-sm" onClick={() => setAnchor(new Date())}>Hoy</button>
          <button className="btn-ghost !p-2" title="Siguiente" aria-label="Siguiente" onClick={() => nav(1)}><ChevronRight size={18} /></button>
        </div>
      </div>

      <GlassCard className="p-3 text-xs text-muted flex flex-wrap gap-3">
        <span><span className="inline-block h-2 w-2 rounded-full bg-primary mr-1" />Eventos</span>
        <span><span className="inline-block h-2 w-2 rounded-full bg-accent mr-1" />Rutinas</span>
        <span><span className="inline-block h-2 w-2 rounded-full bg-warning mr-1" />Tareas</span>
      </GlassCard>

      {view === 'week' && <WeekView weekStart={startOfWeekMonday(anchor)} occurrences={occurrences} onSlotClick={openNew} onEventClick={openEdit} />}
      {view === 'day' && <DayView day={anchor} occurrences={occurrences} onSlotClick={openNew} onEventClick={openEdit} />}
      {view === 'month' && <MonthView anchor={anchor} occurrences={occurrences} onDayClick={(d) => { setAnchor(new Date(`${d}T00:00:00`)); setView('day'); }} onEventClick={openEdit} />}

      <RoutineManager routines={routinesQ.data ?? []} />

      <EventFormModal open={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }} initialDate={initialDate} initialTime={initialTime} editing={editing} />
    </div>
  );
}
