import { useEffect, useState } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/core/ui/Modal';
import { Input } from '@/core/ui/Input';
import { Select } from '@/core/ui/Select';
import { Button } from '@/core/ui/Button';
import { useCreateEvent, useCreateRecurrenceRule, useDeleteEvent, useSetReminders, useUpdateEvent, useUpdateRecurrenceRule, useUpsertEventException } from '@/features/calendar/hooks/useCalendarData';
import type { CalendarOccurrence, RecurrenceFreq } from '@/features/calendar/types';

const schema = z.object({
  title: z.string().min(1, 'Título requerido'),
  description: z.string().optional(),
  start_on: z.string().min(1),
  start_time: z.string().min(1),
  end_on: z.string().min(1),
  end_time: z.string().min(1),
  color: z.string().min(1),
  category: z.string().optional(),
  is_all_day: z.boolean().optional(),
  freq: z.enum(['none', 'daily', 'weekly', 'monthly', 'interval']),
  interval: z.coerce.number().min(1).default(1),
  byweekday: z.array(z.number()).optional(),
  end_date: z.string().optional(),
  reminders: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onClose: () => void;
  initialDate?: string;
  initialTime?: string;
  editing?: CalendarOccurrence | null;
}

const weekDays = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

export function EventFormModal({ open, onClose, initialDate, initialTime, editing }: Props) {
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const deleteEvent = useDeleteEvent();
  const createRule = useCreateRecurrenceRule();
  const updateRule = useUpdateRecurrenceRule();
  const upsertException = useUpsertEventException();
  const setReminders = useSetReminders();
  const [editMode, setEditMode] = useState<'single' | 'series'>('series');

  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: '', description: '', start_on: initialDate ?? '', start_time: initialTime ?? '09:00', end_on: initialDate ?? '', end_time: '10:00', color: '#22d3ee', category: '', is_all_day: false, freq: 'none', interval: 1, byweekday: [], end_date: '', reminders: '10' },
  });
  const freq = watch('freq');
  const byweekday = watch('byweekday') ?? [];

  useEffect(() => {
    if (!open) return;
    if (editing?.sourceEvent) {
      const ev = editing.sourceEvent;
      const s = new Date(editing.startAt);
      const e = new Date(editing.endAt);
      const pad = (n: number) => String(n).padStart(2, '0');
      reset({
        title: editing.title,
        description: editing.description ?? '',
        start_on: editing.occurrenceDate,
        start_time: `${pad(s.getHours())}:${pad(s.getMinutes())}`,
        end_on: editing.occurrenceDate,
        end_time: `${pad(e.getHours())}:${pad(e.getMinutes())}`,
        color: editing.color,
        category: ev.category ?? '',
        is_all_day: ev.is_all_day,
        freq: ev.recurrence_rule?.freq ?? 'none',
        interval: ev.recurrence_rule?.interval ?? 1,
        byweekday: ev.recurrence_rule?.byweekday ?? [],
        end_date: ev.recurrence_rule?.end_date ?? '',
        reminders: '10',
      });
      setEditMode(ev.recurrence_rule ? 'single' : 'series');
    } else {
      const d = initialDate ?? new Date().toISOString().slice(0, 10);
      const t = initialTime ?? '09:00';
      const [h, m] = t.split(':').map(Number);
      const endH = String(Math.min(23, (h ?? 9) + 1)).padStart(2, '0');
      reset({ title: '', description: '', start_on: d, start_time: t, end_on: d, end_time: `${endH}:${String(m ?? 0).padStart(2, '0')}`, color: '#22d3ee', category: '', is_all_day: false, freq: 'none', interval: 1, byweekday: [], end_date: '', reminders: '10' });
    }
  }, [open, editing, initialDate, initialTime, reset]);

  const toggleWeekday = (day: number) => {
    const next = byweekday.includes(day) ? byweekday.filter((d) => d !== day) : [...byweekday, day];
    setValue('byweekday', next);
  };

  const onSubmit = async (v: FormValues) => {
    const startAt = new Date(`${v.start_on}T${v.start_time}:00`).toISOString();
    const endAt = new Date(`${v.end_on}T${v.end_time}:00`).toISOString();
    const reminders = (v.reminders ?? '').split(',').map((s) => Number(s.trim())).filter((n) => !isNaN(n) && n >= 0);

    const buildRule = () => ({
      freq: v.freq as RecurrenceFreq,
      interval: Number(v.interval || 1),
      byweekday: v.freq === 'weekly' ? (v.byweekday?.length ? v.byweekday : [new Date(`${v.start_on}T00:00:00`).getDay()]) : null,
      monthday: v.freq === 'monthly' ? Number(v.start_on.slice(8, 10)) : null,
      start_date: v.start_on,
      end_date: v.end_date || null,
      tz: 'America/La_Paz',
    });

    if (editing?.sourceEvent) {
      const ev = editing.sourceEvent;
      if (ev.recurrence_rule && editMode === 'single') {
        await upsertException.mutateAsync({
          event_id: ev.id, occurrence_date: editing.occurrenceDate, is_cancelled: false,
          override_start_at: startAt, override_end_at: endAt, override_title: v.title,
          override_description: v.description || null, override_color: v.color,
        });
      } else {
        let recurrence_rule_id = ev.recurrence_rule_id;
        if (v.freq === 'none') {
          recurrence_rule_id = null;
        } else if (ev.recurrence_rule_id) {
          await updateRule.mutateAsync({ id: ev.recurrence_rule_id, ...buildRule() });
        } else {
          const rule = await createRule.mutateAsync(buildRule());
          recurrence_rule_id = rule.id;
        }
        await updateEvent.mutateAsync({
          id: ev.id, title: v.title, description: v.description || null, start_at: startAt, end_at: endAt,
          start_on: v.start_on, end_on: v.end_on, color: v.color, category: v.category || null,
          is_all_day: !!v.is_all_day, recurrence_rule_id,
        });
        await setReminders.mutateAsync({ targetType: 'event', targetId: ev.id, minutes: reminders, startAtIso: startAt });
      }
    } else {
      let recurrence_rule_id: string | null = null;
      if (v.freq !== 'none') {
        const rule = await createRule.mutateAsync(buildRule());
        recurrence_rule_id = rule.id;
      }
      const created = await createEvent.mutateAsync({
        title: v.title, description: v.description || null, start_at: startAt, end_at: endAt,
        start_on: v.start_on, end_on: v.end_on, color: v.color, category: v.category || null,
        is_all_day: !!v.is_all_day, recurrence_rule_id,
      });
      if (reminders.length) await setReminders.mutateAsync({ targetType: 'event', targetId: created.id, minutes: reminders, startAtIso: startAt });
    }
    onClose();
  };

  const handleDelete = async () => {
    if (!editing?.sourceEvent) return;
    const ev = editing.sourceEvent;
    if (ev.recurrence_rule) {
      const whole = confirm('¿Eliminar TODA la serie? Aceptar = serie completa, Cancelar = solo esta ocurrencia.');
      if (!whole) {
        await upsertException.mutateAsync({ event_id: ev.id, occurrence_date: editing.occurrenceDate, is_cancelled: true, override_start_at: null, override_end_at: null, override_title: null, override_description: null, override_color: null });
      } else {
        await deleteEvent.mutateAsync(ev.id);
      }
    } else if (confirm('¿Eliminar evento?')) {
      await deleteEvent.mutateAsync(ev.id);
    }
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar evento' : 'Nuevo evento'}>
      <form className="space-y-3" onSubmit={handleSubmit(onSubmit)}>
        {editing?.sourceEvent?.recurrence_rule && (
          <Select label="Aplicar a" value={editMode} onChange={(e) => setEditMode(e.target.value as 'single' | 'series')}
            options={[{ value: 'single', label: 'Solo esta ocurrencia' }, { value: 'series', label: 'Toda la serie' }]} />
        )}
        <Input label="Título" error={errors.title?.message} {...register('title')} />
        <Input label="Descripción" {...register('description')} />
        <div className="grid grid-cols-2 gap-2">
          <Input label="Fecha inicio" type="date" {...register('start_on')} />
          <Input label="Hora inicio" type="time" {...register('start_time')} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input label="Fecha fin" type="date" {...register('end_on')} />
          <Input label="Hora fin" type="time" {...register('end_time')} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input label="Color" type="color" className="h-11 !p-1" {...register('color')} />
          <Input label="Categoría" {...register('category')} />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" className="accent-cyan-400" {...register('is_all_day')} /> Todo el día</label>
        <Select label="Recurrencia" {...register('freq')} options={[
          { value: 'none', label: 'No se repite' }, { value: 'daily', label: 'Diaria' }, { value: 'weekly', label: 'Semanal' },
          { value: 'monthly', label: 'Mensual' }, { value: 'interval', label: 'Cada N días' },
        ]} />
        {freq !== 'none' && (
          <>
            <Input label="Intervalo" type="number" min="1" {...register('interval')} />
            {freq === 'weekly' && (
              <div>
                <div className="text-sm text-muted mb-1.5">Días de la semana</div>
                <div className="flex gap-1.5 flex-wrap">
                  {weekDays.map((d, i) => (
                    <button key={i} type="button" onClick={() => toggleWeekday(i)}
                      className={`h-8 w-8 rounded-full text-xs font-semibold border ${byweekday.includes(i) ? 'bg-primary/25 border-primary text-primary' : 'bg-white/5 border-border/20 text-muted'}`}>{d}</button>
                  ))}
                </div>
              </div>
            )}
            <Input label="Fecha fin (opcional)" type="date" {...register('end_date')} />
          </>
        )}
        <Input label="Recordatorios (min antes, coma)" placeholder="10,30" {...register('reminders')} />
        <div className="flex gap-2 pt-1">
          {editing?.sourceEvent && <Button type="button" variant="ghost" className="text-danger" onClick={() => void handleDelete()}>Eliminar</Button>}
          <Button type="submit" className="flex-1" disabled={isSubmitting}>{isSubmitting ? 'Guardando...' : 'Guardar'}</Button>
        </div>
      </form>
    </Modal>
  );
}
