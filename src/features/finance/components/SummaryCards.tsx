import { GlassCard } from '@/core/ui/GlassCard';
import { formatBs } from '@/core/lib/format';
import type { BudgetSummary } from '@/features/finance/types';

export function SummaryCards({ summary }: { summary: BudgetSummary }) {
  const cards = [
    { label: 'Ingreso del mes', value: formatBs(summary.income), tone: 'text-primary' },
    { label: 'Gastos fijos', value: formatBs(summary.fixedTotal), tone: 'text-warning' },
    { label: 'Disponible', value: formatBs(summary.available), tone: 'text-success' },
    { label: 'Gastado variable', value: formatBs(summary.spentVariable), tone: 'text-danger' },
  ];
  return (
    <div className="grid grid-cols-2 gap-3">
      {cards.map((c) => (
        <GlassCard key={c.label} className="min-w-0 p-4">
          <div className="text-xs text-muted">{c.label}</div>
          <div className={`mt-1 break-words font-display text-sm font-semibold tabular-nums sm:text-lg ${c.tone}`}>{c.value}</div>
        </GlassCard>
      ))}
    </div>
  );
}
