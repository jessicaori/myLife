import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import type { CalendarTask, EventException, EventRecord, RecurrenceRule, Reminder, Routine } from '@/features/calendar/types';

export const calendarKeys = {
  all: ['calendar'] as const,
  events: () => [...calendarKeys.all, 'events'] as const,
  exceptions: () => [...calendarKeys.all, 'exceptions'] as const,
  routines: () => [...calendarKeys.all, 'routines'] as const,
  reminders: (targetType: string, targetId: string) => [...calendarKeys.all, 'reminders', targetType, targetId] as const,
  tasks: () => [...calendarKeys.all, 'tasks'] as const,
};

export function useCalendarEvents() {
  const { user } = useAuth();
  return useQuery({
    queryKey: calendarKeys.events(),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('events').select('*, recurrence_rule:recurrence_rules(*)').order('start_at');
      if (error) throw error;
      return (data ?? []) as EventRecord[];
    },
  });
}

export function useEventExceptions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: calendarKeys.exceptions(),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('event_exceptions').select('*');
      if (error) throw error;
      return (data ?? []) as EventException[];
    },
  });
}

export function useRoutines() {
  const { user } = useAuth();
  return useQuery({
    queryKey: calendarKeys.routines(),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('routines').select('*, recurrence_rule:recurrence_rules(*)').order('created_at');
      if (error) throw error;
      return (data ?? []) as Routine[];
    },
  });
}

export function useCalendarTasks() {
  const { user } = useAuth();
  return useQuery({
    queryKey: calendarKeys.tasks(),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('tasks').select('id,title,notes,due_at,due_on,due_time_local,priority,is_recurring').not('due_on', 'is', null);
      if (error) throw error;
      return (data ?? []) as CalendarTask[];
    },
  });
}

export function useReminders(targetType: 'event' | 'routine' | 'task', targetId: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: calendarKeys.reminders(targetType, targetId ?? 'none'),
    enabled: !!user && !!targetId,
    queryFn: async () => {
      const { data, error } = await supabase.from('reminders').select('*').eq('target_type', targetType).eq('target_id', targetId!);
      if (error) throw error;
      return (data ?? []) as Reminder[];
    },
  });
}

interface EventPayload {
  title: string;
  description: string | null;
  start_at: string;
  end_at: string;
  start_on: string;
  end_on: string;
  color: string;
  category: string | null;
  is_all_day: boolean;
  recurrence_rule_id: string | null;
}

export function useCreateEvent() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: EventPayload) => {
      if (!user) throw new Error('No user');
      const { data, error } = await supabase.from('events').insert({ ...payload, user_id: user.id }).select('*').single();
      if (error) throw error;
      return data as EventRecord;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: calendarKeys.events() }),
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<EventPayload> & { id: string }) => {
      const { error } = await supabase.from('events').update(payload).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: calendarKeys.events() }),
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('events').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: calendarKeys.events() }); qc.invalidateQueries({ queryKey: calendarKeys.exceptions() }); },
  });
}

export function useCreateRecurrenceRule() {
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: Omit<RecurrenceRule, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('No user');
      const { data, error } = await supabase.from('recurrence_rules').insert({ ...payload, user_id: user.id }).select('*').single();
      if (error) throw error;
      return data as RecurrenceRule;
    },
  });
}

export function useUpdateRecurrenceRule() {
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<Omit<RecurrenceRule, 'id' | 'user_id' | 'created_at' | 'updated_at'>> & { id: string }) => {
      const { error } = await supabase.from('recurrence_rules').update(payload).eq('id', id);
      if (error) throw error;
    },
  });
}

export function useUpsertEventException() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: Omit<EventException, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('event_exceptions').upsert({ ...payload, user_id: user.id }, { onConflict: 'event_id,occurrence_date' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: calendarKeys.exceptions() }),
  });
}

export function useCreateRoutine() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: Omit<Routine, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'recurrence_rule'>) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('routines').insert({ ...payload, user_id: user.id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: calendarKeys.routines() }),
  });
}

export function useUpdateRoutine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<Omit<Routine, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'recurrence_rule'>> & { id: string }) => {
      const { error } = await supabase.from('routines').update(payload).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: calendarKeys.routines() }),
  });
}

export function useDeleteRoutine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('routines').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: calendarKeys.routines() }),
  });
}

export function useSetReminders() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ targetType, targetId, minutes, startAtIso }: { targetType: 'event' | 'routine' | 'task'; targetId: string; minutes: number[]; startAtIso?: string | null }) => {
      if (!user) throw new Error('No user');
      await supabase.from('reminders').delete().eq('target_type', targetType).eq('target_id', targetId);
      if (minutes.length > 0) {
        const rows = minutes.map((m) => {
          const remindAt = startAtIso ? new Date(new Date(startAtIso).getTime() - m * 60_000).toISOString() : null;
          return { user_id: user.id, target_type: targetType, target_id: targetId, minutes_before: m, remind_at: remindAt, channel: 'push', is_enabled: true };
        });
        const { error } = await supabase.from('reminders').insert(rows);
        if (error) throw error;
      }
    },
    onSuccess: (_, v) => qc.invalidateQueries({ queryKey: calendarKeys.reminders(v.targetType, v.targetId) }),
  });
}
