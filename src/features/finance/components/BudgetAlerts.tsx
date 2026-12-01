import { AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/core/ui/GlassCard';
import { formatBs } from '@/core/lib/format';
import type { BudgetSummary, Category, Transaction } from '@/features/finance/types';

interface Props {
  summary: BudgetSummary;
  categories: Category[];
  transactions: Transaction[];
}

export function BudgetAlerts({ summary, categories, transactions }: Props) {
  const alerts: string[] = [];
  if (summary.dailySuggested < 0) alerts.push(`Superaste tu presupuesto variable del mes por ${formatBs(Math.abs(summary.remainingVariable))}.`);
  if (summary.freeAfterRecurring < 0 && summary.dailySuggested >= 0) alerts.push('Tus gastos diarios recurrentes superan el presupuesto diario sugerido.');

  const byCat = new Map<string, number>();
  for (const t of transactions.filter((t) => t.type === 'expense' && t.category_id)) {
    byCat.set(t.category_id!, (byCat.get(t.category_id!) ?? 0) + Number(t.amount));
  }
  for (const c of categories) {
    if (c.type !== 'expense' || !c.monthly_budget) continue;
    const spent = byCat.get(c.id) ?? 0;
    if (spent > Number(c.monthly_budget)) {
      alerts.push(`Categoría "${c.name}": gastaste ${formatBs(spent)} de ${formatBs(Number(c.monthly_budget))}.`);
    }
  }

  if (alerts.length === 0) return null;
  return (
    <GlassCard className="p-4 border-warning/30">
      <div className="mb-2 flex items-center gap-2 text-warning font-display text-sm tracking-wide"><AlertTriangle size={16} /> ALERTAS</div>
      <ul className="space-y-1 text-sm text-text/90">
        {alerts.map((a, i) => <li key={i}>• {a}</li>)}
      </ul>
    </GlassCard>
  );
}
