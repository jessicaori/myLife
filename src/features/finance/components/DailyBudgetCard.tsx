import { AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/core/ui/GlassCard';
import { formatBs } from '@/core/lib/format';
import type { BudgetSummary } from '@/features/finance/types';

export function DailyBudgetCard({ summary }: { summary: BudgetSummary }) {
  const overDaily = summary.dailySuggested < 0;
  const overRecurring = summary.freeAfterRecurring < 0;
  return (
    <GlassCard strong className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-xs tracking-[0.25em] text-primary/90">PRESUPUESTO DIARIO SUGERIDO</p>
          <div className={`mt-2 break-words font-display text-2xl font-bold tabular-nums sm:text-3xl ${overDaily ? 'text-danger' : 'text-text neon-text'}`}>
            {formatBs(summary.dailySuggested)}
          </div>
          <p className="mt-1 text-sm text-muted">
            Disponible variable {formatBs(summary.remainingVariable)} ÷ {summary.daysRemaining} días restantes
          </p>
        </div>
        {(overDaily || overRecurring) && <AlertTriangle className="text-warning shrink-0" />}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-border/15 bg-white/5 p-3">
          <div className="text-muted">Gastos diarios recurrentes</div>
          <div className="break-words font-semibold tabular-nums text-warning">{formatBs(summary.recurringDailyTotal)}</div>
        </div>
        <div className="min-w-0 rounded-xl border border-border/15 bg-white/5 p-3">
          <div className="text-muted">Libre tras recurrentes</div>
          <div className={`break-words font-semibold tabular-nums ${overRecurring ? 'text-danger' : 'text-success'}`}>{formatBs(summary.freeAfterRecurring)}</div>
        </div>
      </div>
    </GlassCard>
  );
}
