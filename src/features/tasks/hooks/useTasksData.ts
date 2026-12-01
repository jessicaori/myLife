import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import type { Tag, Task, TaskList, TaskOccurrence, TaskOccurrenceStatus, TaskPriority, TaskRecurrenceRule } from '@/features/tasks/types';

type TaskTagJoin = { tag: Tag | null };
type TaskWithJoins = Omit<Task, 'tags'> & { task_tags?: TaskTagJoin[] };
type OccurrenceWithJoins = Omit<TaskOccurrence, 'task'> & { task?: TaskWithJoins | null };

export const taskKeys = {
  all: ['tasks'] as const,
  lists: () => [...taskKeys.all, 'lists'] as const,
  tasks: () => [...taskKeys.all, 'items'] as const,
  occurrences: (from: string, to: string) => [...taskKeys.all, 'occurrences', from, to] as const,
  allOccurrences: () => [...taskKeys.all, 'occurrences', 'all'] as const,
  tags: () => [...taskKeys.all, 'tags'] as const,
};

export function useTaskLists() {
  const { user } = useAuth();
  return useQuery({
    queryKey: taskKeys.lists(),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('task_lists').select('*').order('sort_order').order('name');
      if (error) throw error;
      return (data ?? []) as TaskList[];
    },
  });
}

export function useTasks() {
  const { user } = useAuth();
  return useQuery({
    queryKey: taskKeys.tasks(),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tasks')
        .select('*, recurrence_rule:task_recurrence_rules(*), list:task_lists(*), subtasks(*), task_tags(tag:tags(*))')
        .eq('is_archived', false)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return ((data ?? []) as unknown as TaskWithJoins[]).map((t) => ({
        ...t,
        tags: (t.task_tags ?? []).map((tt) => tt.tag).filter((tag): tag is Tag => !!tag),
      })) as Task[];
    },
  });
}

export function useOccurrences(from: string, to: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: taskKeys.occurrences(from, to),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('task_occurrences')
        .select('*, task:tasks(*, recurrence_rule:task_recurrence_rules(*), list:task_lists(*), subtasks(*), task_tags(tag:tags(*)))')
        .gte('occurrence_date', from)
        .lte('occurrence_date', to)
        .order('occurrence_date');
      if (error) throw error;
      return ((data ?? []) as unknown as OccurrenceWithJoins[]).map((o) => ({
        ...o,
        task: o.task ? { ...o.task, tags: (o.task.task_tags ?? []).map((tt) => tt.tag).filter((tag): tag is Tag => !!tag) } : undefined,
      })) as TaskOccurrence[];
    },
  });
}

export function useAllOccurrences() {
  const { user } = useAuth();
  return useQuery({
    queryKey: taskKeys.allOccurrences(),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('task_occurrences').select('id,task_id,occurrence_date,status,completed_at');
      if (error) throw error;
      return (data ?? []) as Pick<TaskOccurrence, 'id' | 'task_id' | 'occurrence_date' | 'status' | 'completed_at'>[];
    },
  });
}

export function useTags() {
  const { user } = useAuth();
  return useQuery({
    queryKey: taskKeys.tags(),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('tags').select('*').order('name');
      if (error) throw error;
      return (data ?? []) as Tag[];
    },
  });
}

export function useCreateTaskList() {
  const qc = useQueryClient(); const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: { name: string; color: string }) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('task_lists').insert({ ...payload, user_id: user.id, icon: 'list', sort_order: 0 });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: taskKeys.lists() }),
  });
}

export function useCreateTag() {
  const qc = useQueryClient(); const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: { name: string; color: string }) => {
      if (!user) throw new Error('No user');
      const { data, error } = await supabase.from('tags').insert({ ...payload, user_id: user.id }).select('*').single();
      if (error) throw error;
      return data as Tag;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: taskKeys.tags() }),
  });
}

interface TaskPayload {
  title: string; notes: string | null; list_id: string | null; priority: TaskPriority;
  due_on: string | null; due_time_local: string | null; due_at: string | null;
  is_recurring: boolean; recurrence_rule_id: string | null;
}

export function useCreateTask() {
  const qc = useQueryClient(); const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: TaskPayload & { tagIds?: string[] }) => {
      if (!user) throw new Error('No user');
      const { tagIds, ...taskData } = payload;
      const { data, error } = await supabase.from('tasks').insert({ ...taskData, user_id: user.id }).select('*').single();
      if (error) throw error;
      if (tagIds?.length) {
        const rows = tagIds.map((tag_id) => ({ user_id: user.id, task_id: data.id, tag_id }));
        await supabase.from('task_tags').insert(rows);
      }
      return data as Task;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: taskKeys.tasks() }); qc.invalidateQueries({ queryKey: taskKeys.all }); },
  });
}

export function useUpdateTask() {
  const qc = useQueryClient(); const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ id, tagIds, ...payload }: Partial<TaskPayload> & { id: string; tagIds?: string[] }) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('tasks').update(payload).eq('id', id);
      if (error) throw error;
      if (tagIds) {
        await supabase.from('task_tags').delete().eq('task_id', id);
        if (tagIds.length) await supabase.from('task_tags').insert(tagIds.map((tag_id) => ({ user_id: user.id, task_id: id, tag_id })));
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: taskKeys.tasks() }); qc.invalidateQueries({ queryKey: taskKeys.all }); },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('tasks').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: taskKeys.all }),
  });
}

export function useCreateRecurrenceRule() {
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: Omit<TaskRecurrenceRule, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('No user');
      const { data, error } = await supabase.from('task_recurrence_rules').insert({ ...payload, user_id: user.id }).select('*').single();
      if (error) throw error;
      return data as TaskRecurrenceRule;
    },
  });
}

export function useUpsertOccurrence() {
  const qc = useQueryClient(); const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: { task_id: string; occurrence_date: string; status: TaskOccurrenceStatus; completed_at?: string | null; skipped_at?: string | null; postponed_to_date?: string | null }) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('task_occurrences').upsert({ ...payload, user_id: user.id }, { onConflict: 'task_id,occurrence_date' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: taskKeys.all }),
  });
}

export function useCreateSubtask() {
  const qc = useQueryClient(); const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: { task_id: string; title: string }) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('subtasks').insert({ ...payload, user_id: user.id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: taskKeys.all }),
  });
}

export function useToggleSubtask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, is_done }: { id: string; is_done: boolean }) => {
      const { error } = await supabase.from('subtasks').update({ is_done }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: taskKeys.all }),
  });
}
