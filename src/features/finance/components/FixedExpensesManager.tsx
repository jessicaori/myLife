import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '@/core/ui/GlassCard';
import { Button } from '@/core/ui/Button';
import { Input } from '@/core/ui/Input';
import { formatBs } from '@/core/lib/format';
import { useCreateFixedExpense, useDeleteFixedExpense, useUpdateFixedExpense } from '@/features/finance/hooks/useFinanceData';
import type { FixedExpense } from '@/features/finance/types';

export function FixedExpensesManager({ expenses }: { expenses: FixedExpense[] }) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const create = useCreateFixedExpense();
  const update = useUpdateFixedExpense();
  const del = useDeleteFixedExpense();

  const total = expenses.filter((e) => e.active).reduce((s, e) => s + Number(e.amount), 0);

  const add = async () => {
    if (!name.trim() || !amount) return;
    await create.mutateAsync({ name: name.trim(), amount: Number(amount), active: true });
    setName(''); setAmount('');
  };

  return (
    <GlassCard className="p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm tracking-widest text-primary/90">GASTOS FIJOS</h3>
        <span className="text-sm text-warning font-semibold">{formatBs(total)}</span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_120px_auto]">
        <Input placeholder="Nombre (ej. Alquiler)" value={name} onChange={(e) => setName(e.target.value)} />
        <Input placeholder="Bs" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <Button variant="ghost" title="Agregar gasto fijo" aria-label="Agregar gasto fijo" onClick={() => void add()} disabled={create.isPending}><Plus size={16} /></Button>
      </div>
      <div className="space-y-2">
        {expenses.map((e) => (
          <div key={e.id} className="flex items-center gap-3 rounded-xl border border-border/15 bg-white/5 px-3 py-2">
            <input type="checkbox" checked={e.active} onChange={(ev) => update.mutate({ id: e.id, active: ev.target.checked })} className="accent-cyan-400" />
            <div className="flex-1 min-w-0">
              <div className={`truncate text-sm font-medium ${!e.active ? 'text-muted line-through' : ''}`} title={e.name}>{e.name}</div>
            </div>
            <div className="shrink-0 text-sm font-semibold tabular-nums text-warning">{formatBs(Number(e.amount))}</div>
            <button className="btn-ghost !p-2 text-danger" title="Eliminar gasto fijo" aria-label="Eliminar gasto fijo" onClick={() => { if (confirm('¿Eliminar gasto fijo?')) del.mutate(e.id); }}><Trash2 size={15} /></button>
          </div>
        ))}
        {expenses.length === 0 && <p className="text-sm text-muted">Agrega tus gastos fijos (alquiler, luz, internet...).</p>}
      </div>
    </GlassCard>
  );
}
