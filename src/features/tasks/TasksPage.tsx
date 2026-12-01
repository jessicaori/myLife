import { useEffect, useMemo, useState } from 'react';
import { addDays, format } from 'date-fns';
import { CheckSquare, Plus } from 'lucide-react';
import { GlassCard } from '@/core/ui/GlassCard';
import { Button } from '@/core/ui/Button';
import { LoadingScreen } from '@/core/ui/LoadingScreen';
import { TaskFormModal } from './components/TaskFormModal';
import { TaskItem } from './components/TaskItem';
import { TaskMetrics } from './components/TaskMetrics';
import { useAllOccurrences, useCreateTaskList, useDeleteTask, useOccurrences, useTags, useTaskLists, useTasks, useUpsertOccurrence } from './hooks/useTasksData';
import { matchesTaskRule, ymd } from './lib/recurrence';
import type { Task, TaskOccurrence, TaskOccurrenceStatus } from './types';

function todayStr() { return ymd(new Date()); }

export function TasksPage() {
  const today = todayStr();
  const [tab, setTab] = useState<'today' | 'upcoming' | 'metrics'>('today');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [filterList, setFilterList] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [newList, setNewList] = useState('');

  const tasksQ = useTasks();
  const listsQ = useTaskLists();
  const tagsQ = useTags();
  const occQ = useOccurrences(today, today);
  const upcomingOccQ = useOccurrences(today, ymd(addDays(new Date(), 7)));
  const allOccQ = useAllOccurrences();
  const upsertOcc = useUpsertOccurrence();
  const deleteTask = useDeleteTask();
  const createList = useCreateTaskList();

  const tasks = tasksQ.data ?? [];
  const lists = listsQ.data ?? [];
  const tags = tagsQ.data ?? [];
  const occurrences = occQ.data ?? [];
  const upcomingOccurrences = upcomingOccQ.data ?? [];

  useEffect(() => {
    if (!tasks.length) return;
    const existing = new Set(occurrences.map((o) => `${o.task_id}|${o.occurrence_date}`));
    const toCreate: { task: Task; date: string }[] = [];
    for (const t of tasks) {
      if (t.is_recurring && t.recurrence_rule) {
        if (matchesTaskRule(new Date(`${today}T00:00:00`), t.recurrence_rule) && !existing.has(`${t.id}|${today}`)) toCreate.push({ task: t, date: today });
      } else if (t.due_on === today && !existing.has(`${t.id}|${today}`)) {
        toCreate.push({ task: t, date: today });
      }
    }
    toCreate.forEach(({ task, date }) => { upsertOcc.mutate({ task_id: task.id, occurrence_date: date, status: 'pending' }); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, today, occQ.data]);

  const todayItems = useMemo(() => {
    const occMap = new Map(occurrences.map((o) => [o.task_id, o]));
    return tasks
      .filter((t) => {
        if (t.is_recurring && t.recurrence_rule) return matchesTaskRule(new Date(`${today}T00:00:00`), t.recurrence_rule);
        return t.due_on === today;
      })
      .map((task) => ({ task, occurrence: occMap.get(task.id) }))
      .filter(({ task, occurrence }) => {
        if (filterList && task.list_id !== filterList) return false;
        if (filterPriority && task.priority !== filterPriority) return false;
        if (filterStatus && (occurrence?.status ?? 'pending') !== filterStatus) return false;
        return true;
      });
  }, [tasks, occurrences, today, filterList, filterPriority, filterStatus]);

  const overdue = useMemo(() => tasks.filter((t) => !t.is_recurring && t.due_on && t.due_on < today).map((task) => ({ task, occurrence: undefined as TaskOccurrence | undefined, date: task.due_on! })), [tasks, today]);

  const setStatus = (task: Task, date: string, status: TaskOccurrenceStatus) => {
    upsertOcc.mutate({ task_id: task.id, occurrence_date: date, status, completed_at: status === 'done' ? new Date().toISOString() : null, skipped_at: status === 'skipped' ? new Date().toISOString() : null, postponed_to_date: null });
  };

  const postpone = (task: Task, date: string) => {
    const next = ymd(addDays(new Date(`${date}T00:00:00`), 1));
    upsertOcc.mutate({ task_id: task.id, occurrence_date: date, status: 'skipped', skipped_at: new Date().toISOString(), postponed_to_date: next });
    upsertOcc.mutate({ task_id: task.id, occurrence_date: next, status: 'pending' });
  };

  const loading = tasksQ.isLoading || listsQ.isLoading || tagsQ.isLoading || occQ.isLoading;
  if (loading) return <LoadingScreen message="Cargando tareas..." />;

  const pending = todayItems.filter((i) => (i.occurrence?.status ?? 'pending') === 'pending');
  const done = todayItems.filter((i) => i.occurrence?.status === 'done');
  const skipped = todayItems.filter((i) => i.occurrence?.status === 'skipped');

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="glass-panel flex h-11 w-11 items-center justify-center text-primary shadow-glow"><CheckSquare size={22} /></div>
          <div>
            <h1 className="page-title">Tareas</h1>
            <p className="text-sm text-muted">{format(new Date(), "EEEE d 'de' MMMM")}</p>
          </div>
        </div>
        <Button variant="ghost" className="!px-3" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={16} /> Tarea</Button>
      </header>

      <div className="flex gap-1">
        {([['today', 'Hoy'], ['upcoming', 'Próximas'], ['metrics', 'Métricas']] as const).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-3 py-1.5 rounded-xl text-sm font-medium border ${tab === k ? 'bg-primary/20 border-primary/40 text-primary' : 'bg-white/5 border-border/15 text-muted'}`}>{label}</button>
        ))}
      </div>

      {tab !== 'metrics' && (
        <GlassCard className="p-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <select className="input-glass !py-2 text-sm" value={filterList} onChange={(e) => setFilterList(e.target.value)}><option value="">Todas las listas</option>{lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
          <select className="input-glass !py-2 text-sm" value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}><option value="">Prioridad</option><option value="low">Baja</option><option value="medium">Media</option><option value="high">Alta</option><option value="urgent">Urgente</option></select>
          <select className="input-glass !py-2 text-sm" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}><option value="">Estado</option><option value="pending">Pendiente</option><option value="done">Hecha</option><option value="skipped">Omitida</option></select>
        </GlassCard>
      )}

      {tab === 'today' && (
        <div className="space-y-4">
          {overdue.length > 0 && (
            <GlassCard className="p-4 space-y-2 border-danger/25">
              <div className="font-display text-sm tracking-widest text-danger">ATRASADAS</div>
              {overdue.map(({ task, occurrence, date }) => <TaskItem key={`${task.id}-${date}`} task={task} occurrence={occurrence} date={date} onStatus={setStatus} onEdit={(t) => { setEditing(t); setFormOpen(true); }} onDelete={(t) => { if (confirm('¿Eliminar tarea?')) deleteTask.mutate(t.id); }} onPostpone={postpone} />)}
            </GlassCard>
          )}
          <GlassCard className="p-4 space-y-2">
            <div className="font-display text-sm tracking-widest text-primary/90">PENDIENTES ({pending.length})</div>
            {pending.map(({ task, occurrence }) => <TaskItem key={task.id} task={task} occurrence={occurrence} date={today} onStatus={setStatus} onEdit={(t) => { setEditing(t); setFormOpen(true); }} onDelete={(t) => { if (confirm('¿Eliminar tarea?')) deleteTask.mutate(t.id); }} onPostpone={postpone} />)}
            {pending.length === 0 && <p className="text-sm text-muted">No hay pendientes para hoy.</p>}
          </GlassCard>
          <GlassCard className="p-4 space-y-2">
            <div className="font-display text-sm tracking-widest text-success/90">HECHAS ({done.length})</div>
            {done.map(({ task, occurrence }) => <TaskItem key={task.id} task={task} occurrence={occurrence} date={today} onStatus={setStatus} onEdit={(t) => { setEditing(t); setFormOpen(true); }} onDelete={(t) => { if (confirm('¿Eliminar tarea?')) deleteTask.mutate(t.id); }} onPostpone={postpone} />)}
            {done.length === 0 && <p className="text-sm text-muted">Aún no completas tareas hoy.</p>}
          </GlassCard>
          {skipped.length > 0 && (
            <GlassCard className="p-4 space-y-2">
              <div className="font-display text-sm tracking-widest text-muted">OMITIDAS ({skipped.length})</div>
              {skipped.map(({ task, occurrence }) => <TaskItem key={task.id} task={task} occurrence={occurrence} date={today} onStatus={setStatus} onEdit={(t) => { setEditing(t); setFormOpen(true); }} onDelete={(t) => { if (confirm('¿Eliminar tarea?')) deleteTask.mutate(t.id); }} onPostpone={postpone} />)}
            </GlassCard>
          )}
        </div>
      )}

      {tab === 'upcoming' && (
        <GlassCard className="p-4 space-y-2">
          <div className="font-display text-sm tracking-widest text-primary/90">PRÓXIMOS 7 DÍAS</div>
          {upcomingOccurrences.filter((o) => o.status !== 'done').slice(0, 30).map((o) => (
            <div key={o.id} className="rounded-xl border border-border/15 bg-white/5 px-3 py-2.5 text-sm">
              <div className="break-words font-medium leading-snug">{o.task?.title ?? 'Tarea'}</div>
              <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-muted">
                <span>{o.occurrence_date}</span>
                <span>{o.task?.priority}</span>
                <span>{o.status}</span>
              </div>
            </div>
          ))}
          {upcomingOccurrences.length === 0 && <p className="text-sm text-muted">Sin ocurrencias próximas.</p>}
        </GlassCard>
      )}

      {tab === 'metrics' && <TaskMetrics occurrences={allOccQ.data ?? []} />}

      <GlassCard className="p-4 space-y-2">
        <div className="font-display text-sm tracking-widest text-primary/90">LISTAS</div>
        <div className="flex gap-2">
          <input className="input-glass" placeholder="Nueva lista" value={newList} onChange={(e) => setNewList(e.target.value)} />
          <Button variant="ghost" onClick={async () => { if (!newList.trim()) return; await createList.mutateAsync({ name: newList.trim(), color: '#22d3ee' }); setNewList(''); }}>Crear</Button>
        </div>
        <div className="flex flex-wrap gap-2">{lists.map((l) => <span key={l.id} className="px-2 py-1 rounded-full text-xs border border-border/20 bg-white/5">{l.name}</span>)}</div>
      </GlassCard>

      <TaskFormModal open={formOpen} onClose={() => { setFormOpen(false); setEditing(null); }} lists={lists} tags={tags} editing={editing} defaultDate={today} />
    </div>
  );
}
