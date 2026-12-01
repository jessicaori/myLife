-- Phase 4: quiet hours for notifications
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.notification_quiet_hours (
  user_id uuid primary key references auth.users(id) on delete cascade,
  is_enabled boolean not null default false,
  start_local time not null default '22:00:00',
  end_local time not null default '07:00:00',
  timezone text not null default 'America/La_Paz',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notification_quiet_hours enable row level security;

drop policy if exists "notification_quiet_hours_select_own" on public.notification_quiet_hours;
create policy "notification_quiet_hours_select_own"
on public.notification_quiet_hours for select
using (auth.uid() = user_id);

drop policy if exists "notification_quiet_hours_insert_own" on public.notification_quiet_hours;
create policy "notification_quiet_hours_insert_own"
on public.notification_quiet_hours for insert
with check (auth.uid() = user_id);

drop policy if exists "notification_quiet_hours_update_own" on public.notification_quiet_hours;
create policy "notification_quiet_hours_update_own"
on public.notification_quiet_hours for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop trigger if exists set_notification_quiet_hours_updated_at on public.notification_quiet_hours;
create trigger set_notification_quiet_hours_updated_at
before update on public.notification_quiet_hours
for each row execute function public.set_updated_at();
