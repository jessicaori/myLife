import { useState } from 'react';
import { Plus, Power, Trash2 } from 'lucide-react';
import { GlassCard } from '@/core/ui/GlassCard';
import { Button } from '@/core/ui/Button';
import { Input } from '@/core/ui/Input';
import { Select } from '@/core/ui/Select';
import { Modal } from '@/core/ui/Modal';
import { useCreateRecurrenceRule, useCreateRoutine, useDeleteRoutine, useUpdateRoutine } from '@/features/calendar/hooks/useCalendarData';
import type { RecurrenceFreq, Routine } from '@/features/calendar/types';

const weekDays = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

export function RoutineManager({ routines }: { routines: Routine[] }) {
  const [open, setOpen] = useState(false);
  const createRule = useCreateRecurrenceRule();
  const createRoutine = useCreateRoutine();
  const updateRoutine = useUpdateRoutine();
  const deleteRoutine = useDeleteRoutine();
  const [form, setForm] = useState({ name: '', description: '', start_time_local: '07:00', end_time_local: '07:30', color: '#22d3ee', freq: 'daily' as RecurrenceFreq, byweekday: [1, 2, 3, 4, 5] as number[] });

  const submit = async () => {
    if (!form.name.trim()) return;
    const rule = await createRule.mutateAsync({
      freq: form.freq, interval: 1, byweekday: form.freq === 'weekly' ? form.byweekday : null,
      monthday: null, start_date: new Date().toISOString().slice(0, 10), end_date: null, tz: 'America/La_Paz',
    });
    await createRoutine.mutateAsync({
      name: form.name.trim(), description: form.description || null, start_time_local: form.start_time_local,
      end_time_local: form.end_time_local || null, color: form.color, is_active: true, recurrence_rule_id: rule.id,
    });
    setOpen(false);
    setForm({ name: '', description: '', start_time_local: '07:00', end_time_local: '07:30', color: '#22d3ee', freq: 'daily', byweekday: [1, 2, 3, 4, 5] });
  };

  const toggleDay = (d: number) => setForm((f) => ({ ...f, byweekday: f.byweekday.includes(d) ? f.byweekday.filter((x) => x !== d) : [...f.byweekday, d] }));

  return (
    <GlassCard className="p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm tracking-widest text-primary/90">RUTINAS</h3>
        <Button variant="ghost" className="!px-3 !py-1.5 text-sm" onClick={() => setOpen(true)}><Plus size={16} /> Nueva</Button>
      </div>
      <div className="space-y-2">
        {routines.map((r) => (
          <div key={r.id} className="flex items-center gap-3 rounded-xl border border-border/15 bg-white/5 px-3 py-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: r.color }} />
            <div className="flex-1 min-w-0">
              <div className={`text-sm font-medium ${!r.is_active ? 'text-muted line-through' : ''}`}>{r.name}</div>
              <div className="text-xs text-muted">{r.start_time_local.slice(0, 5)}{r.end_time_local ? ` - ${r.end_time_local.slice(0, 5)}` : ''} · {r.recurrence_rule?.freq ?? 'diaria'}</div>
            </div>
            <button className="btn-ghost !p-2" onClick={() => updateRoutine.mutate({ id: r.id, is_active: !r.is_active })} title={r.is_active ? 'Desactivar' : 'Activar'}>
              <Power size={15} className={r.is_active ? 'text-success' : 'text-muted'} />
            </button>
            <button className="btn-ghost !p-2 text-danger" onClick={() => { if (confirm('¿Eliminar rutina?')) deleteRoutine.mutate(r.id); }}><Trash2 size={15} /></button>
          </div>
        ))}
        {routines.length === 0 && <p className="text-sm text-muted">Sin rutinas. Crea una para bloquear tu horario.</p>}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Nueva rutina">
        <div className="space-y-3">
          <Input label="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Descripción" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <Input label="Inicio" type="time" value={form.start_time_local} onChange={(e) => setForm({ ...form, start_time_local: e.target.value })} />
            <Input label="Fin" type="time" value={form.end_time_local} onChange={(e) => setForm({ ...form, end_time_local: e.target.value })} />
          </div>
          <Input label="Color" type="color" className="h-11 !p-1" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
          <Select label="Frecuencia" value={form.freq} onChange={(e) => setForm({ ...form, freq: e.target.value as RecurrenceFreq })}
            options={[{ value: 'daily', label: 'Diaria' }, { value: 'weekly', label: 'Días específicos' }, { value: 'interval', label: 'Cada N días' }]} />
          {form.freq === 'weekly' && (
            <div className="flex gap-1.5 flex-wrap">
              {weekDays.map((d, i) => (
                <button key={i} type="button" onClick={() => toggleDay(i)}
                  className={`h-8 w-8 rounded-full text-xs font-semibold border ${form.byweekday.includes(i) ? 'bg-primary/25 border-primary text-primary' : 'bg-white/5 border-border/20 text-muted'}`}>{d}</button>
              ))}
            </div>
          )}
          <Button className="w-full" onClick={() => void submit()} disabled={createRoutine.isPending || createRule.isPending}>Guardar rutina</Button>
        </div>
      </Modal>
    </GlassCard>
  );
}
