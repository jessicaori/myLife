import { useEffect, useState } from 'react';
import { GlassCard } from '@/core/ui/GlassCard';
import { Input } from '@/core/ui/Input';
import { Button } from '@/core/ui/Button';
import { formatBs } from '@/core/lib/format';
import { useUpsertMonthlySettings } from '@/features/finance/hooks/useFinanceData';
import type { BudgetSummary } from '@/features/finance/types';

interface Props { monthStart: string; summary: BudgetSummary; currentIncome: number; }

export function MonthlyConfig({ monthStart, summary, currentIncome }: Props) {
  const [income, setIncome] = useState(String(currentIncome || ''));
  const upsert = useUpsertMonthlySettings(monthStart);
  useEffect(() => { setIncome(String(currentIncome || '')); }, [currentIncome]);

  return (
    <GlassCard className="p-5 space-y-3">
      <h3 className="font-display text-sm tracking-widest text-primary/90">CONFIGURACIÓN DEL MES</h3>
      <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
        <Input label="Ingreso del mes (Bs)" type="number" min="0" step="0.01" value={income} onChange={(e) => setIncome(e.target.value)} />
        <Button onClick={() => upsert.mutate(Number(income || 0))} disabled={upsert.isPending}>{upsert.isPending ? '...' : 'Guardar'}</Button>
      </div>
      <div className="text-sm text-muted">Tras gastos fijos ({formatBs(summary.fixedTotal)}), te quedan <span className="text-success font-semibold">{formatBs(summary.available)}</span> disponibles.</div>
    </GlassCard>
  );
}
