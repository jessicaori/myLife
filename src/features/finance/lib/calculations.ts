import { endOfMonth, getDaysInMonth, isSameMonth } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { APP_TIMEZONE } from '@/core/lib/date';
import type { BudgetSplit, BudgetSummary, FixedExpense, Transaction } from '@/features/finance/types';

export const DEFAULT_BUDGET_SPLIT = {
  savings_pct: 20,
  variable_pct: 50,
  goals_pct: 20,
  emergency_pct: 10,
};

export function getMonthStart(date: Date = new Date()): string {
  const zoned = toZonedTime(date, APP_TIMEZONE);
  const y = zoned.getFullYear();
  const m = String(zoned.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

export function getMonthLabel(monthStart: string): string {
  const [ys, ms] = monthStart.split('-');
  const y = Number(ys); const m = Number(ms);
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('es-BO', { month: 'long', year: 'numeric' });
}

export function daysRemainingInMonth(monthStart: string, now = new Date()): number {
  const [ys, ms] = monthStart.split('-');
  const y = Number(ys); const m = Number(ms);
  const monthDate = new Date(y, m - 1, 1);
  const zonedNow = toZonedTime(now, APP_TIMEZONE);
  const daysInMonth = getDaysInMonth(monthDate);
  if (!isSameMonth(zonedNow, monthDate)) {
    return zonedNow > endOfMonth(monthDate) ? 0 : daysInMonth;
  }
  return Math.max(1, daysInMonth - zonedNow.getDate() + 1);
}

export function computeBudgetSummary(args: {
  monthStart: string;
  income: number;
  fixedExpenses: FixedExpense[];
  split: BudgetSplit;
  transactions: Transaction[];
  now?: Date;
}): BudgetSummary {
  const { monthStart, income, fixedExpenses, split, transactions, now = new Date() } = args;
  const fixedTotal = fixedExpenses.filter((e) => e.active).reduce((sum, e) => sum + Number(e.amount), 0);
  const available = Math.max(0, income - fixedTotal);
  const variableBudget = (available * Number(split.variable_pct)) / 100;
  const savingsBudget = (available * Number(split.savings_pct)) / 100;
  const goalsBudget = (available * Number(split.goals_pct)) / 100;
  const emergencyBudget = (available * Number(split.emergency_pct)) / 100;

  const monthTx = transactions.filter((t) => t.occurred_on.startsWith(monthStart.slice(0, 7)));
  const spentVariable = monthTx
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const remainingVariable = variableBudget - spentVariable;

  const [ys2, ms2] = monthStart.split('-');
  const y2 = Number(ys2); const m2 = Number(ms2);
  const monthDate = new Date(y2, m2 - 1, 1);
  const daysInMonth = getDaysInMonth(monthDate);
  const daysRemaining = daysRemainingInMonth(monthStart, now);
  const dailySuggested = daysRemaining > 0 ? remainingVariable / daysRemaining : 0;

  const recurringDailyTotal = monthTx
    .filter((t) => t.type === 'expense' && t.is_recurring_daily)
    .reduce((sum, t) => sum + Number(t.recurring_daily_amount ?? t.amount), 0);
  const freeAfterRecurring = dailySuggested - recurringDailyTotal;

  return {
    income,
    fixedTotal,
    available,
    split,
    variableBudget,
    savingsBudget,
    goalsBudget,
    emergencyBudget,
    spentVariable,
    remainingVariable,
    daysInMonth,
    daysRemaining,
    dailySuggested,
    recurringDailyTotal,
    freeAfterRecurring,
  };
}

export interface AntExpenseSignal {
  categoryId: string | null;
  categoryName: string;
  total: number;
  count: number;
  avg: number;
}

export function detectAntExpenses(transactions: Transaction[], thresholdAmount = 30, minCount = 4): AntExpenseSignal[] {
  const expenseTx = transactions.filter((t) => t.type === 'expense' && Number(t.amount) <= thresholdAmount);
  const grouped = new Map<string, AntExpenseSignal>();
  for (const tx of expenseTx) {
    const key = tx.category_id ?? '__none__';
    const current = grouped.get(key) ?? {
      categoryId: tx.category_id,
      categoryName: tx.category?.name ?? 'Sin categoría',
      total: 0,
      count: 0,
      avg: 0,
    };
    current.total += Number(tx.amount);
    current.count += 1;
    current.avg = current.total / current.count;
    grouped.set(key, current);
  }
  return Array.from(grouped.values())
    .filter((g) => g.count >= minCount)
    .sort((a, b) => b.total - a.total);
}
