import { useEffect, useState } from 'react';
import { GlassCard } from '@/core/ui/GlassCard';
import { Button } from '@/core/ui/Button';
import { formatBs } from '@/core/lib/format';
import type { BudgetSummary } from '@/features/finance/types';
import { useUpsertBudgetSplit } from '@/features/finance/hooks/useFinanceData';

interface Props { monthStart: string; summary: BudgetSummary; }

const fields = [
  { key: 'savings_pct', label: 'Ahorro', color: 'accent-primary' },
  { key: 'variable_pct', label: 'Gastos variables', color: 'accent-secondary' },
  { key: 'goals_pct', label: 'Metas', color: 'accent-accent' },
  { key: 'emergency_pct', label: 'Imprevistos', color: 'accent-warning' },
] as const;

export function BudgetSplitEditor({ monthStart, summary }: Props) {
  const upsert = useUpsertBudgetSplit(monthStart);
  const [split, setSplit] = useState({
    savings_pct: Number(summary.split.savings_pct),
    variable_pct: Number(summary.split.variable_pct),
    goals_pct: Number(summary.split.goals_pct),
    emergency_pct: Number(summary.split.emergency_pct),
  });

  useEffect(() => {
    setSplit({
      savings_pct: Number(summary.split.savings_pct),
      variable_pct: Number(summary.split.variable_pct),
      goals_pct: Number(summary.split.goals_pct),
      emergency_pct: Number(summary.split.emergency_pct),
    });
  }, [summary.split]);

  const total = split.savings_pct + split.variable_pct + split.goals_pct + split.emergency_pct;
  const amounts = {
    savings_pct: (summary.available * split.savings_pct) / 100,
    variable_pct: (summary.available * split.variable_pct) / 100,
    goals_pct: (summary.available * split.goals_pct) / 100,
    emergency_pct: (summary.available * split.emergency_pct) / 100,
  };

  return (
    <GlassCard className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-sm tracking-widest text-primary/90">REPARTO DEL DISPONIBLE</h3>
          <p className="text-xs text-muted">Sobre {formatBs(summary.available)} disponibles</p>
        </div>
        <div className={`text-sm font-semibold ${Math.round(total) === 100 ? 'text-success' : 'text-danger'}`}>{total.toFixed(0)}%</div>
      </div>
      {fields.map((f) => (
        <div key={f.key} className="space-y-1">
          <div className="flex flex-wrap justify-between gap-x-2 text-sm"><span>{f.label}</span><span className="shrink-0 text-muted tabular-nums">{split[f.key].toFixed(0)}% · {formatBs(amounts[f.key])}</span></div>
          <input type="range" min={0} max={100} step={1} value={split[f.key]}
            onChange={(e) => setSplit((s) => ({ ...s, [f.key]: Number(e.target.value) }))}
            aria-label={`${f.label} (porcentaje)`}
            className="w-full accent-cyan-400" />
        </div>
      ))}
      <Button className="w-full" disabled={Math.round(total) !== 100 || upsert.isPending} onClick={() => upsert.mutate(split)}>
        {upsert.isPending ? 'Guardando...' : 'Guardar reparto'}
      </Button>
    </GlassCard>
  );
}
