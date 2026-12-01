import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';

export interface QuietHoursRow {
  user_id: string;
  is_enabled: boolean;
  start_local: string;
  end_local: string;
  timezone: string;
}

const key = ['notification-quiet-hours'] as const;

export function useQuietHours() {
  const { user } = useAuth();
  return useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('notification_quiet_hours').select('*').maybeSingle();
      if (error) throw error;
      return (data ?? {
        user_id: user?.id ?? '',
        is_enabled: false,
        start_local: '22:00',
        end_local: '07:00',
        timezone: 'America/La_Paz',
      }) as QuietHoursRow;
    },
  });
}

export function useUpsertQuietHours() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: { is_enabled: boolean; start_local: string; end_local: string }) => {
      if (!user) throw new Error('No user');
      const { error } = await supabase.from('notification_quiet_hours').upsert({
        user_id: user.id,
        ...payload,
        timezone: 'America/La_Paz',
      }, { onConflict: 'user_id' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
}
