export type CategoryType = 'expense' | 'income';
export type TransactionType = 'expense' | 'income';
export type GoalStatus = 'active' | 'completed' | 'paused' | 'cancelled';

export interface Category {
  id: string;
  user_id: string;
  name: string;
  color: string;
  icon: string;
  type: CategoryType;
  monthly_budget: number | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  category_id: string | null;
  occurred_at: string;
  occurred_on: string;
  note: string | null;
  is_recurring_daily: boolean;
  recurring_daily_amount: number | null;
  created_at: string;
  updated_at: string;
  category?: Category | null;
}

export interface FixedExpense {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  category_id: string | null;
  active: boolean;
  day_of_month: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MonthlySettings {
  id: string;
  user_id: string;
  month: string;
  income_amount: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BudgetSplit {
  id: string;
  user_id: string;
  month: string;
  savings_pct: number;
  variable_pct: number;
  goals_pct: number;
  emergency_pct: number;
  created_at: string;
  updated_at: string;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  target_date: string | null;
  status: GoalStatus;
  color: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  contributions_total?: number;
}

export interface GoalContribution {
  id: string;
  user_id: string;
  goal_id: string;
  amount: number;
  contributed_at: string;
  contributed_on: string;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface BudgetSummary {
  income: number;
  fixedTotal: number;
  available: number;
  split: BudgetSplit;
  variableBudget: number;
  savingsBudget: number;
  goalsBudget: number;
  emergencyBudget: number;
  spentVariable: number;
  remainingVariable: number;
  daysInMonth: number;
  daysRemaining: number;
  dailySuggested: number;
  recurringDailyTotal: number;
  freeAfterRecurring: number;
}
