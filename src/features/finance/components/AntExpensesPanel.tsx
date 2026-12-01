import { Bug } from 'lucide-react';
import { GlassCard } from '@/core/ui/GlassCard';
import { formatBs } from '@/core/lib/format';
import type { AntExpenseSignal } from '@/features/finance/lib/calculations';

export function AntExpensesPanel({ signals }: { signals: AntExpenseSignal[] }) {
  if (signals.length === 0) return null;
  return (
    <GlassCard className="p-5 space-y-3">
      <h3 className="font-display text-sm tracking-widest text-primary/90 flex items-center gap-2"><Bug size={16} /> GASTOS HORMIGA</h3>
      <p className="text-xs text-muted">Categorías con muchos gastos pequeños (≤ Bs 30). Se van sumando.</p>
      {signals.map((s) => (
        <div key={s.categoryId ?? 'none'} className="flex flex-wrap items-center justify-between gap-x-2 rounded-xl border border-warning/20 bg-warning/5 px-3 py-2 text-sm">
          <div className="min-w-0">
            <div className="truncate font-medium" title={s.categoryName}>{s.categoryName}</div>
            <div className="text-xs text-muted">{s.count} movimientos · prom. {formatBs(s.avg)}</div>
          </div>
          <div className="shrink-0 font-display font-semibold tabular-nums text-warning">{formatBs(s.total)}</div>
        </div>
      ))}
    </GlassCard>
  );
}
