import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import type { NotificationKind } from '@/features/notifications/NotificationService';

export interface NotificationPrefRow {
  id: string;
  user_id: string;
  type: NotificationKind;
  enabled: boolean;
  sound_key: string;
}

const key = ['notification-prefs'] as const;

export function useNotificationPrefs() {
  const { user } = useAuth();
  return useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('notification_preferences').select('*');
      if (error) throw error;
      return (data ?? []) as NotificationPrefRow[];
    },
  });
}

export function useUpsertNotificationPref() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: { type: NotificationKind; enabled: boolean; sound_key: string }) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('notification_preferences').upsert(
        { user_id: user.id, ...payload },
        { onConflict: 'user_id,type' },
      );
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
}

export function useEnsureNotificationPrefs() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('No user');
      const defaults: { type: NotificationKind; enabled: boolean; sound_key: string }[] = [
        { type: 'event', enabled: true, sound_key: 'bubble' },
        { type: 'routine', enabled: true, sound_key: 'bubble' },
        { type: 'task', enabled: true, sound_key: 'chime' },
        { type: 'finance', enabled: true, sound_key: 'droplet' },
      ];
      for (const d of defaults) {
        await supabase.from('notification_preferences').upsert({ user_id: user.id, ...d }, { onConflict: 'user_id,type' });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
}
