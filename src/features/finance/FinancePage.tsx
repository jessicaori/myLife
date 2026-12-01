import { useMemo, useState } from 'react';
import { PiggyBank, Wallet } from 'lucide-react';
import { GlassCard } from '@/core/ui/GlassCard';
import { LoadingScreen } from '@/core/ui/LoadingScreen';
import { formatBs } from '@/core/lib/format';
import { MonthSelector } from './components/MonthSelector';
import { SummaryCards } from './components/SummaryCards';
import { DailyBudgetCard } from './components/DailyBudgetCard';
import { BudgetAlerts } from './components/BudgetAlerts';
import { BudgetSplitEditor } from './components/BudgetSplitEditor';
import { CategoryManager } from './components/CategoryManager';
import { FixedExpensesManager } from './components/FixedExpensesManager';
import { TransactionsTable } from './components/TransactionsTable';
import { TransactionForm } from './components/TransactionForm';
import { GoalsPanel } from './components/GoalsPanel';
import { FinanceCharts } from './components/FinanceCharts';
import { AntExpensesPanel } from './components/AntExpensesPanel';
import { MonthlyConfig } from './components/MonthlyConfig';
import {
  getCurrentMonth,
  useAllMonthlySettings,
  useAllTransactions,
  useBudgetSplit,
  useCategories,
  useFixedExpenses,
  useMonthlySettings,
  useSavingsGoals,
  useTransactions,
} from './hooks/useFinanceData';
import { computeBudgetSummary, DEFAULT_BUDGET_SPLIT, detectAntExpenses } from './lib/calculations';
import type { BudgetSplit, Transaction } from './types';

export function FinancePage() {
  const [monthStart, setMonthStart] = useState(getCurrentMonth());
  const [txOpen, setTxOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const categoriesQ = useCategories();
  const txQ = useTransactions(monthStart);
  const allTxQ = useAllTransactions();
  const fixedQ = useFixedExpenses();
  const settingsQ = useMonthlySettings(monthStart);
  const allSettingsQ = useAllMonthlySettings();
  const splitQ = useBudgetSplit(monthStart);
  const goalsQ = useSavingsGoals();

  const loading = categoriesQ.isLoading || txQ.isLoading || allTxQ.isLoading || fixedQ.isLoading || settingsQ.isLoading || allSettingsQ.isLoading || splitQ.isLoading || goalsQ.isLoading;
  const categories = categoriesQ.data ?? [];
  const transactions = txQ.data ?? [];
  const allTransactions = allTxQ.data ?? [];
  const fixedExpenses = fixedQ.data ?? [];
  const goals = goalsQ.data ?? [];
  const income = Number(settingsQ.data?.income_amount ?? 0);

  const split: BudgetSplit = splitQ.data ?? {
    id: 'default', user_id: '', month: monthStart, ...DEFAULT_BUDGET_SPLIT, created_at: '', updated_at: '',
  };

  const summary = useMemo(() => computeBudgetSummary({
    monthStart, income, fixedExpenses, split, transactions,
  }), [monthStart, income, fixedExpenses, split, transactions]);

  const antExpenses = useMemo(() => detectAntExpenses(transactions), [transactions]);

  const cumulativeSavings = useMemo(() => {
    const fixedTotal = fixedExpenses.filter((e) => e.active).reduce((s, e) => s + Number(e.amount), 0);
    const settingsMap = new Map((allSettingsQ.data ?? []).map((s) => [s.month, Number(s.income_amount)]));

    const months = new Set<string>();
    for (const s of allSettingsQ.data ?? []) months.add(s.month.slice(0, 7));
    for (const t of allTransactions) months.add(t.occurred_on.slice(0, 7));

    let total = 0;
    for (const m of months) {
      const month = `${m}-01`;
      const monthIncome = settingsMap.get(month) ?? 0;
      const available = Math.max(0, monthIncome - fixedTotal);
      const monthTx = allTransactions.filter((t) => t.occurred_on.startsWith(m));
      const spent = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
      const incomeTx = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
      total += available - spent + incomeTx;
    }
    return total;
  }, [allTransactions, allSettingsQ.data, fixedExpenses]);

  if (loading) return <LoadingScreen message="Cargando finanzas..." />;

  const anyError = categoriesQ.error || txQ.error || allTxQ.error || fixedQ.error || settingsQ.error || allSettingsQ.error || splitQ.error || goalsQ.error;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="glass-panel flex h-11 w-11 shrink-0 items-center justify-center text-primary shadow-glow">
            <Wallet size={22} />
          </div>
          <div className="min-w-0">
            <h1 className="page-title">Finanzas</h1>
            <p className="text-sm text-muted">Control mensual en bolivianos.</p>
          </div>
        </div>
        <GlassCard className="w-full shrink-0 px-3 py-2 text-right sm:w-auto">
          <div className="flex items-center justify-end gap-1 text-[11px] text-muted">
            <PiggyBank size={13} className="text-success" /> Saldo acumulado
          </div>
          <div className={`break-words font-display text-sm font-semibold tabular-nums sm:text-base ${cumulativeSavings >= 0 ? 'text-success' : 'text-danger'}`}>
            {formatBs(cumulativeSavings)}
          </div>
        </GlassCard>
      </header>

      <div className="flex justify-center"><MonthSelector monthStart={monthStart} onChange={setMonthStart} /></div>

      {anyError ? (
        <GlassCard className="p-4 border-danger/30 text-danger text-sm">
          Error cargando datos: {(anyError as Error).message}
        </GlassCard>
      ) : null}

      <BudgetAlerts summary={summary} categories={categories} transactions={transactions} />
      <DailyBudgetCard summary={summary} />
      <SummaryCards summary={summary} />
      <MonthlyConfig monthStart={monthStart} summary={summary} currentIncome={income} />
      <BudgetSplitEditor monthStart={monthStart} summary={summary} />
      <FixedExpensesManager expenses={fixedExpenses} />
      <FinanceCharts transactions={transactions} />
      <AntExpensesPanel signals={antExpenses} />
      <TransactionsTable
        monthStart={monthStart}
        transactions={transactions}
        categories={categories}
        onNew={() => { setEditingTx(null); setTxOpen(true); }}
        onEdit={(tx) => { setEditingTx(tx); setTxOpen(true); }}
      />
      <CategoryManager categories={categories} />
      <GoalsPanel goals={goals} />

      <TransactionForm
        open={txOpen}
        onClose={() => { setTxOpen(false); setEditingTx(null); }}
        monthStart={monthStart}
        categories={categories}
        editing={editingTx}
      />
    </div>
  );
}
