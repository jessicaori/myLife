import { useState } from 'react';
import { Plus, Target } from 'lucide-react';
import { GlassCard } from '@/core/ui/GlassCard';
import { Button } from '@/core/ui/Button';
import { Input } from '@/core/ui/Input';
import { Modal } from '@/core/ui/Modal';
import { formatBs } from '@/core/lib/format';
import { useAddGoalContribution, useCreateGoal } from '@/features/finance/hooks/useFinanceData';
import type { SavingsGoal } from '@/features/finance/types';

function GoalCard({ goal }: { goal: SavingsGoal }) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const add = useAddGoalContribution(goal.id);
  const saved = Number(goal.contributions_total ?? 0);
  const target = Number(goal.target_amount);
  const pct = target > 0 ? Math.min(100, (saved / target) * 100) : 0;
  const remaining = Math.max(0, target - saved);

  let suggestedMonthly: number | null = null;
  const estimatedDate: string | null = null;
  if (goal.target_date) {
    const now = new Date();
    const end = new Date(goal.target_date);
    const months = Math.max(1, (end.getFullYear() - now.getFullYear()) * 12 + (end.getMonth() - now.getMonth()) + 1);
    suggestedMonthly = remaining / months;
  }

  const submit = async () => {
    if (!amount) return;
    await add.mutateAsync({ amount: Number(amount), contributed_on: date, note: null });
    setAmount(''); setOpen(false);
  };

  return (
    <div className="rounded-xl border border-border/15 bg-white/5 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: goal.color }} /><span className="min-w-0 truncate font-medium" title={goal.name}>{goal.name}</span></div>
        <Button variant="ghost" className="shrink-0 !px-2 !py-1 text-xs" onClick={() => setOpen(true)}><Plus size={14} /> Aporte</Button>
      </div>
      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${goal.color}, #d946ef)` }} />
      </div>
      <div className="flex flex-wrap justify-between gap-x-2 text-xs text-muted">
        <span className="min-w-0 tabular-nums">{formatBs(saved)} / {formatBs(target)}</span><span className="shrink-0">{pct.toFixed(0)}%</span>
      </div>
      {suggestedMonthly !== null && <div className="text-xs text-muted">Aporte sugerido: <span className="text-primary font-medium">{formatBs(suggestedMonthly)}/mes</span></div>}
      {estimatedDate && <div className="text-xs text-muted">Estimado: {estimatedDate}</div>}
      <Modal open={open} onClose={() => setOpen(false)} title={`Aporte a ${goal.name}`}>
        <div className="space-y-3">
          <Input label="Monto (Bs)" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Input label="Fecha" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Button className="w-full" onClick={() => void submit()} disabled={add.isPending}>{add.isPending ? 'Guardando...' : 'Guardar aporte'}</Button>
        </div>
      </Modal>
    </div>
  );
}

export function GoalsPanel({ goals }: { goals: SavingsGoal[] }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [color, setColor] = useState('#a78bfa');
  const create = useCreateGoal();

  const submit = async () => {
    if (!name.trim() || !target) return;
    await create.mutateAsync({ name: name.trim(), target_amount: Number(target), target_date: targetDate || null, color });
    setName(''); setTarget(''); setTargetDate(''); setOpen(false);
  };

  return (
    <GlassCard className="p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm tracking-widest text-primary/90 flex items-center gap-2"><Target size={16} /> METAS DE AHORRO</h3>
        <Button variant="ghost" className="!px-3 !py-1.5 text-sm" onClick={() => setOpen(true)}><Plus size={16} /> Nueva</Button>
      </div>
      <div className="space-y-2">
        {goals.map((g) => <GoalCard key={g.id} goal={g} />)}
        {goals.length === 0 && <p className="text-sm text-muted">Crea una meta para empezar a ahorrar con propósito.</p>}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Nueva meta">
        <div className="space-y-3">
          <Input label="Nombre" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Monto objetivo (Bs)" type="number" min="0" step="0.01" value={target} onChange={(e) => setTarget(e.target.value)} />
          <Input label="Fecha límite (opcional)" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          <Input label="Color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-11 !p-1" />
          <Button className="w-full" onClick={() => void submit()} disabled={create.isPending}>{create.isPending ? 'Guardando...' : 'Crear meta'}</Button>
        </div>
      </Modal>
    </GlassCard>
  );
}
