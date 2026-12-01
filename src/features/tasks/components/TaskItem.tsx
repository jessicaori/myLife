import { useState } from 'react';
import { CalendarClock, ChevronDown, ChevronRight, Pencil, SkipForward, Trash2 } from 'lucide-react';
import { cn } from '@/core/lib/utils';
import type { Task, TaskOccurrence, TaskOccurrenceStatus } from '@/features/tasks/types';
import { useCreateSubtask, useToggleSubtask } from '@/features/tasks/hooks/useTasksData';

interface Props {
  task: Task;
  occurrence?: TaskOccurrence;
  date: string;
  onStatus: (task: Task, date: string, status: TaskOccurrenceStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onPostpone: (task: Task, date: string) => void;
}

const priorityColor: Record<string, string> = { low: 'text-slate-300', medium: 'text-primary', high: 'text-warning', urgent: 'text-danger' };

export function TaskItem({ task, occurrence, date, onStatus, onEdit, onDelete, onPostpone }: Props) {
  const [open, setOpen] = useState(false);
  const [newSub, setNewSub] = useState('');
  const createSubtask = useCreateSubtask();
  const toggleSubtask = useToggleSubtask();
  const status = occurrence?.status ?? 'pending';
  const done = status === 'done';

  const handleCheck = () => {
    onStatus(task, date, done ? 'pending' : 'done');
  };

  return (
    <div className={cn('rounded-xl border px-3 py-2.5 transition', done ? 'border-success/25 bg-success/5' : 'border-border/15 bg-white/5')}>
      <div className="flex items-start gap-2.5">
        <button onClick={handleCheck} className={cn('mt-0.5 h-5 w-5 shrink-0 rounded-md border flex items-center justify-center transition', done ? 'bg-success/25 border-success text-success' : 'border-border/40 hover:border-primary')}
          aria-label={done ? 'Marcar pendiente' : 'Marcar hecha'}>
          {done && <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12l4 4 10-10" /></svg>}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <button onClick={() => setOpen((v) => !v)} className="mt-0.5 shrink-0 text-muted hover:text-text" aria-label={open ? 'Contraer detalles' : 'Expandir detalles'}>
              {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            <span className={cn('min-w-0 flex-1 break-words text-sm font-medium leading-snug', done && 'line-through text-muted')}>{task.title}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 pl-6 text-xs text-muted">
            <span className={cn('text-[10px] font-semibold uppercase tracking-wide', priorityColor[task.priority])}>{task.priority}</span>
            {task.is_recurring && <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] text-primary">recurrente</span>}
            {task.due_time_local && <span>{task.due_time_local.slice(0, 5)}</span>}
            {task.list?.name && <span>{task.list.name}</span>}
            {(task.tags ?? []).map((t) => <span key={t.id} style={{ color: t.color }}>#{t.name}</span>)}
          </div>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-end gap-1 border-t border-border/10 pt-2">
        {status !== 'skipped' && <button className="btn-ghost !p-2" title="Omitir" aria-label="Omitir" onClick={() => onStatus(task, date, 'skipped')}><SkipForward size={15} /></button>}
        <button className="btn-ghost !p-2" title="Pasar a mañana" aria-label="Pasar a mañana" onClick={() => onPostpone(task, date)}><CalendarClock size={15} /></button>
        <button className="btn-ghost !p-2" title="Editar" aria-label="Editar" onClick={() => onEdit(task)}><Pencil size={15} /></button>
        <button className="btn-ghost !p-2 text-danger" title="Eliminar" aria-label="Eliminar" onClick={() => onDelete(task)}><Trash2 size={15} /></button>
      </div>

      {open && (
        <div className="mt-2 space-y-2 pl-6">
          {task.notes && <p className="text-sm text-muted">{task.notes}</p>}
          {(task.subtasks ?? []).map((s) => (
            <label key={s.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={s.is_done} onChange={(e) => toggleSubtask.mutate({ id: s.id, is_done: e.target.checked })} className="accent-cyan-400" />
              <span className={cn(s.is_done && 'line-through text-muted')}>{s.title}</span>
            </label>
          ))}
          <div className="flex gap-2">
            <input value={newSub} onChange={(e) => setNewSub(e.target.value)} placeholder="Nueva subtarea..." className="input-glass !py-1.5 text-sm" />
            <button className="btn-ghost !px-2 text-sm" onClick={async () => { if (!newSub.trim()) return; await createSubtask.mutateAsync({ task_id: task.id, title: newSub.trim() }); setNewSub(''); }}>+</button>
          </div>
        </div>
      )}
    </div>
  );
}
