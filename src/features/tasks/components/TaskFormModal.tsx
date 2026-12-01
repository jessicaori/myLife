import { useEffect, useState } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/core/ui/Modal';
import { Input } from '@/core/ui/Input';
import { Select } from '@/core/ui/Select';
import { Button } from '@/core/ui/Button';
import { useCreateRecurrenceRule, useCreateTag, useCreateTask, useUpdateTask } from '@/features/tasks/hooks/useTasksData';
import { useSetReminders } from '@/features/calendar/hooks/useCalendarData';
import type { RecurrenceFreq, Tag, Task, TaskList, TaskPriority } from '@/features/tasks/types';

const schema = z.object({
  title: z.string().min(1, 'Título requerido'),
  notes: z.string().optional(),
  list_id: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  due_on: z.string().optional(),
  due_time_local: z.string().optional(),
  is_recurring: z.boolean().optional(),
  freq: z.enum(['daily', 'weekly', 'monthly', 'interval']).optional(),
  interval: z.coerce.number().min(1).optional(),
  byweekday: z.array(z.number()).optional(),
  end_date: z.string().optional(),
  reminders: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;
const weekDays = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

interface Props { open: boolean; onClose: () => void; lists: TaskList[]; tags: Tag[]; editing?: Task | null; defaultDate?: string; }

export function TaskFormModal({ open, onClose, lists, tags, editing, defaultDate }: Props) {
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const createRule = useCreateRecurrenceRule();
  const createTag = useCreateTag();
  const setReminders = useSetReminders();
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');

  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: '', notes: '', list_id: '', priority: 'medium', due_on: defaultDate ?? '', due_time_local: '', is_recurring: false, freq: 'daily', interval: 1, byweekday: [], end_date: '', reminders: '10' },
  });
  const isRecurring = watch('is_recurring');
  const freq = watch('freq');
  const byweekday = watch('byweekday') ?? [];

  useEffect(() => {
    if (!open) return;
    if (editing) {
      reset({
        title: editing.title, notes: editing.notes ?? '', list_id: editing.list_id ?? '', priority: editing.priority,
        due_on: editing.due_on ?? '', due_time_local: editing.due_time_local?.slice(0, 5) ?? '',
        is_recurring: editing.is_recurring, freq: editing.recurrence_rule?.freq ?? 'daily', interval: editing.recurrence_rule?.interval ?? 1,
        byweekday: editing.recurrence_rule?.byweekday ?? [], end_date: editing.recurrence_rule?.end_date ?? '', reminders: '10',
      });
      setSelectedTags((editing.tags ?? []).map((t) => t.id));
    } else {
      reset({ title: '', notes: '', list_id: '', priority: 'medium', due_on: defaultDate ?? '', due_time_local: '', is_recurring: false, freq: 'daily', interval: 1, byweekday: [], end_date: '', reminders: '10' });
      setSelectedTags([]);
    }
  }, [open, editing, defaultDate, reset]);

  const toggleWeekday = (d: number) => setValue('byweekday', byweekday.includes(d) ? byweekday.filter((x) => x !== d) : [...byweekday, d]);
  const toggleTag = (id: string) => setSelectedTags((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  const addTag = async () => {
    if (!newTag.trim()) return;
    const tag = await createTag.mutateAsync({ name: newTag.trim(), color: '#a78bfa' });
    setSelectedTags((p) => [...p, tag.id]);
    setNewTag('');
  };

  const onSubmit = async (v: FormValues) => {
    let recurrence_rule_id: string | null = editing?.recurrence_rule_id ?? null;
    if (v.is_recurring) {
      const rulePayload = {
        freq: (v.freq ?? 'daily') as RecurrenceFreq, interval: Number(v.interval ?? 1),
        byweekday: v.freq === 'weekly' ? (v.byweekday?.length ? v.byweekday : null) : null,
        monthday: v.freq === 'monthly' && v.due_on ? Number(v.due_on.slice(8, 10)) : null,
        start_date: v.due_on || new Date().toISOString().slice(0, 10), end_date: v.end_date || null, tz: 'America/La_Paz',
      };
      if (!recurrence_rule_id) {
        const rule = await createRule.mutateAsync(rulePayload);
        recurrence_rule_id = rule.id;
      }
    } else {
      recurrence_rule_id = null;
    }

    const payload = {
      title: v.title, notes: v.notes || null, list_id: v.list_id || null, priority: v.priority as TaskPriority,
      due_on: v.due_on || null, due_time_local: v.due_time_local || null,
      due_at: v.due_on && v.due_time_local ? new Date(`${v.due_on}T${v.due_time_local}:00`).toISOString() : null,
      is_recurring: !!v.is_recurring, recurrence_rule_id, tagIds: selectedTags,
    };

    const reminders = (v.reminders ?? '').split(',').map((s) => Number(s.trim())).filter((n) => !isNaN(n) && n >= 0);
    const startAtIso = payload.due_at ?? (v.due_on ? new Date(`${v.due_on}T09:00:00`).toISOString() : null);
    if (editing) {
      await updateTask.mutateAsync({ id: editing.id, ...payload });
      if (reminders.length && startAtIso) await setReminders.mutateAsync({ targetType: 'task', targetId: editing.id, minutes: reminders, startAtIso });
    } else {
      const created = await createTask.mutateAsync(payload);
      if (reminders.length && startAtIso) await setReminders.mutateAsync({ targetType: 'task', targetId: created.id, minutes: reminders, startAtIso });
    }
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar tarea' : 'Nueva tarea'}>
      <form className="space-y-3" onSubmit={handleSubmit(onSubmit)}>
        <Input label="Título" error={errors.title?.message} {...register('title')} />
        <Input label="Notas" {...register('notes')} />
        <div className="grid grid-cols-2 gap-2">
          <Select label="Prioridad" {...register('priority')} options={[{ value: 'low', label: 'Baja' }, { value: 'medium', label: 'Media' }, { value: 'high', label: 'Alta' }, { value: 'urgent', label: 'Urgente' }]} />
          <Select label="Lista" {...register('list_id')} options={[{ value: '', label: 'Sin lista' }, ...lists.map((l) => ({ value: l.id, label: l.name }))]} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input label="Fecha" type="date" {...register('due_on')} />
          <Input label="Hora" type="time" {...register('due_time_local')} />
        </div>
        <Input label="Recordatorios (min antes, ej. 10,30)" {...register('reminders')} />
        <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" className="accent-cyan-400" {...register('is_recurring')} /> Tarea recurrente</label>
        {isRecurring && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Select label="Frecuencia" {...register('freq')} options={[{ value: 'daily', label: 'Diaria' }, { value: 'weekly', label: 'Semanal' }, { value: 'monthly', label: 'Mensual' }, { value: 'interval', label: 'Cada N días' }]} />
              <Input label="Intervalo" type="number" min="1" {...register('interval')} />
            </div>
            {freq === 'weekly' && (
              <div className="flex gap-1.5 flex-wrap">
                {weekDays.map((d, i) => (
                  <button key={i} type="button" onClick={() => toggleWeekday(i)} className={`h-8 w-8 rounded-full text-xs font-semibold border ${byweekday.includes(i) ? 'bg-primary/25 border-primary text-primary' : 'bg-white/5 border-border/20 text-muted'}`}>{d}</button>
                ))}
              </div>
            )}
            <Input label="Fecha fin (opcional)" type="date" {...register('end_date')} />
          </>
        )}
        <div>
          <div className="text-sm text-muted mb-1.5">Etiquetas</div>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {tags.map((t) => (
              <button key={t.id} type="button" onClick={() => toggleTag(t.id)} className={`px-2 py-1 rounded-full text-xs border ${selectedTags.includes(t.id) ? 'border-primary/50 text-primary bg-primary/15' : 'border-border/20 text-muted bg-white/5'}`}>{t.name}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <Input placeholder="Nueva etiqueta" value={newTag} onChange={(e) => setNewTag(e.target.value)} />
            <Button type="button" variant="ghost" onClick={() => void addTag()}>+</Button>
          </div>
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting}>{isSubmitting ? 'Guardando...' : 'Guardar'}</Button>
      </form>
    </Modal>
  );
}
