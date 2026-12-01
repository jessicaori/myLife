import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import { getMonthStart } from '@/features/finance/lib/calculations';
import type {
  BudgetSplit,
  Category,
  CategoryType,
  FixedExpense,
  GoalContribution,
  MonthlySettings,
  SavingsGoal,
  Transaction,
} from '@/features/finance/types';

export const financeKeys = {
  all: ['finance'] as const,
  categories: () => [...financeKeys.all, 'categories'] as const,
  transactions: (month: string) => [...financeKeys.all, 'transactions', month] as const,
  allTransactions: () => [...financeKeys.all, 'transactions', 'all'] as const,
  fixedExpenses: () => [...financeKeys.all, 'fixed-expenses'] as const,
  monthlySettings: (month: string) => [...financeKeys.all, 'monthly-settings', month] as const,
  allMonthlySettings: () => [...financeKeys.all, 'monthly-settings', 'all'] as const,
  budgetSplit: (month: string) => [...financeKeys.all, 'budget-split', month] as const,
  goals: () => [...financeKeys.all, 'goals'] as const,
  contributions: (goalId: string) => [...financeKeys.all, 'contributions', goalId] as const,
};

export function useCategories() {
  const { user } = useAuth();
  return useQuery({
    queryKey: financeKeys.categories(),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('categories').select('*').order('type').order('name');
      if (error) throw error;
      return (data ?? []) as Category[];
    },
  });
}

export function useTransactions(monthStart: string) {
  const { user } = useAuth();
  const monthPrefix = monthStart.slice(0, 7);
  return useQuery({
    queryKey: financeKeys.transactions(monthStart),
    enabled: !!user,
    queryFn: async () => {
      const start = `${monthPrefix}-01`;
      const [ys, ms] = monthPrefix.split('-');
      const y = Number(ys); const m = Number(ms);
      const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
      const { data, error } = await supabase
        .from('transactions')
        .select('*, category:categories(*)')
        .gte('occurred_on', start)
        .lt('occurred_on', nextMonth)
        .order('occurred_on', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Transaction[];
    },
  });
}

export function useAllTransactions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: financeKeys.allTransactions(),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('transactions').select('amount,type,occurred_on');
      if (error) throw error;
      return (data ?? []) as Pick<Transaction, 'amount' | 'type' | 'occurred_on'>[];
    },
  });
}

export function useFixedExpenses() {
  const { user } = useAuth();
  return useQuery({
    queryKey: financeKeys.fixedExpenses(),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('fixed_expenses').select('*').order('created_at');
      if (error) throw error;
      return (data ?? []) as FixedExpense[];
    },
  });
}

export function useMonthlySettings(monthStart: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: financeKeys.monthlySettings(monthStart),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('monthly_settings').select('*').eq('month', monthStart).maybeSingle();
      if (error) throw error;
      return (data as MonthlySettings | null) ?? null;
    },
  });
}

export function useAllMonthlySettings() {
  const { user } = useAuth();
  return useQuery({
    queryKey: financeKeys.allMonthlySettings(),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('monthly_settings').select('month,income_amount').order('month');
      if (error) throw error;
      return (data ?? []) as Pick<MonthlySettings, 'month' | 'income_amount'>[];
    },
  });
}

export function useBudgetSplit(monthStart: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: financeKeys.budgetSplit(monthStart),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('budget_split').select('*').eq('month', monthStart).maybeSingle();
      if (error) throw error;
      return (data as BudgetSplit | null) ?? null;
    },
  });
}

export function useSavingsGoals() {
  const { user } = useAuth();
  return useQuery({
    queryKey: financeKeys.goals(),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('savings_goals')
        .select('*, goal_contributions(amount)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return ((data ?? []) as (SavingsGoal & { goal_contributions?: { amount: number }[] })[]).map((g) => {
        const { goal_contributions, ...rest } = g;
        return { ...rest, contributions_total: (goal_contributions ?? []).reduce((s, c) => s + Number(c.amount), 0) } as SavingsGoal;
      });
    },
  });
}

export function useGoalContributions(goalId: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: financeKeys.contributions(goalId ?? 'none'),
    enabled: !!user && !!goalId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('goal_contributions')
        .select('*')
        .eq('goal_id', goalId!)
        .order('contributed_on', { ascending: false });
      if (error) throw error;
      return (data ?? []) as GoalContribution[];
    },
  });
}

export function useUpsertMonthlySettings(monthStart: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (income_amount: number) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('monthly_settings').upsert({ user_id: user.id, month: monthStart, income_amount }, { onConflict: 'user_id,month' });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.monthlySettings(monthStart) });
      qc.invalidateQueries({ queryKey: financeKeys.allMonthlySettings() });
    },
  });
}

export function useUpsertBudgetSplit(monthStart: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (split: Omit<BudgetSplit, 'id' | 'user_id' | 'month' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('budget_split').upsert({ user_id: user.id, month: monthStart, ...split }, { onConflict: 'user_id,month' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.budgetSplit(monthStart) }),
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: { name: string; color: string; icon: string; type: CategoryType; monthly_budget: number | null }) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('categories').insert({ ...payload, user_id: user.id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.categories() }),
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<Category> & { id: string }) => {
      const { error } = await supabase.from('categories').update(payload).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: financeKeys.categories() }); qc.invalidateQueries({ queryKey: financeKeys.all }); },
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: financeKeys.categories() }); qc.invalidateQueries({ queryKey: financeKeys.all }); },
  });
}

export interface TransactionPayload {
  type: 'expense' | 'income';
  amount: number;
  category_id: string | null;
  occurred_on: string;
  occurred_at: string;
  note: string | null;
  is_recurring_daily: boolean;
  recurring_daily_amount: number | null;
}

export function useCreateTransaction(monthStart: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: TransactionPayload) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('transactions').insert({ ...payload, user_id: user.id });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.transactions(monthStart) });
      qc.invalidateQueries({ queryKey: financeKeys.allTransactions() });
    },
  });
}

export function useUpdateTransaction(monthStart: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: TransactionPayload & { id: string }) => {
      const { error } = await supabase.from('transactions').update(payload).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.transactions(monthStart) });
      qc.invalidateQueries({ queryKey: financeKeys.allTransactions() });
    },
  });
}

export function useDeleteTransaction(monthStart: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.transactions(monthStart) });
      qc.invalidateQueries({ queryKey: financeKeys.allTransactions() });
    },
  });
}

export function useCreateFixedExpense() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: { name: string; amount: number; active: boolean }) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('fixed_expenses').insert({ ...payload, user_id: user.id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.fixedExpenses() }),
  });
}

export function useUpdateFixedExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<FixedExpense> & { id: string }) => {
      const { error } = await supabase.from('fixed_expenses').update(payload).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.fixedExpenses() }),
  });
}

export function useDeleteFixedExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('fixed_expenses').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.fixedExpenses() }),
  });
}

export function useCreateGoal() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: { name: string; target_amount: number; target_date: string | null; color: string }) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('savings_goals').insert({ ...payload, user_id: user.id, status: 'active' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.goals() }),
  });
}

export function useAddGoalContribution(goalId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: { amount: number; contributed_on: string; note: string | null }) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('goal_contributions').insert({
        user_id: user.id,
        goal_id: goalId,
        amount: payload.amount,
        contributed_on: payload.contributed_on,
        contributed_at: new Date(`${payload.contributed_on}T12:00:00`).toISOString(),
        note: payload.note,
      });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: financeKeys.goals() }); qc.invalidateQueries({ queryKey: financeKeys.contributions(goalId) }); },
  });
}

export function getCurrentMonth() {
  return getMonthStart(new Date());
}
