import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import webpush from 'npm:web-push@3.6.7';
import { formatInTimeZone, fromZonedTime } from 'npm:date-fns-tz@3.2.0';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')!;
const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')!;
const vapidSubject = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@example.com';
const TZ = 'America/La_Paz';

webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
const supabase = createClient(supabaseUrl, serviceRoleKey);

interface RecurrenceRule {
  freq: string;
  interval: number;
  byweekday: number[] | null;
  monthday: number | null;
  start_date: string;
  end_date: string | null;
}

interface TargetInfo {
  title: string;
  url: string;
  startIso: string | null;
  timeLocal: string;
  rule: RecurrenceRule | null;
  eventId: string | null;
}

interface ReminderRow {
  id: string;
  user_id: string;
  target_type: string;
  target_id: string;
  minutes_before: number;
  remind_at: string | null;
  occurrence_date: string | null;
  channel: string;
}

function utcDate(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function ymd(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

function matchesRule(day: Date, rule: RecurrenceRule): boolean {
  const start = utcDate(rule.start_date);
  if (day.getTime() < start.getTime()) return false;
  if (rule.end_date && day.getTime() > utcDate(rule.end_date).getTime()) return false;
  const interval = Math.max(1, rule.interval || 1);
  const diff = Math.round((day.getTime() - start.getTime()) / 86_400_000);
  switch (rule.freq) {
    case 'daily':
    case 'interval':
      return diff % interval === 0;
    case 'weekly': {
      const weeks = Math.floor(diff / 7);
      if (weeks % interval !== 0) return false;
      const days = rule.byweekday?.length ? rule.byweekday : [start.getUTCDay()];
      return days.includes(day.getUTCDay());
    }
    case 'monthly': {
      const months = (day.getUTCFullYear() - start.getUTCFullYear()) * 12 + day.getUTCMonth() - start.getUTCMonth();
      if (months < 0 || months % interval !== 0) return false;
      const target = rule.monthday ?? start.getUTCDate();
      const lastDay = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 0)).getUTCDate();
      return day.getUTCDate() === Math.min(target, lastDay);
    }
    default:
      return false;
  }
}

function nextMatch(currentYmd: string, rule: RecurrenceRule): string | null {
  let day = addDays(utcDate(currentYmd), 1);
  for (let i = 0; i < 3660; i += 1) {
    if (matchesRule(day, rule)) return ymd(day);
    day = addDays(day, 1);
  }
  return null;
}

function localTimeFromIso(iso: string | null | undefined, fallback = '09:00'): string {
  if (!iso) return fallback;
  try {
    return formatInTimeZone(new Date(iso), TZ, 'HH:mm:ss');
  } catch {
    return fallback;
  }
}

function combineLocal(dateStr: string, time: string): string {
  const normalized = time.length === 5 ? `${time}:00` : time;
  return fromZonedTime(`${dateStr}T${normalized}`, TZ).toISOString();
}

function localNow(): { date: string; minutes: number } {
  const date = formatInTimeZone(new Date(), TZ, 'yyyy-MM-dd');
  const time = formatInTimeZone(new Date(), TZ, 'HH:mm');
  const [h, m] = time.split(':').map(Number);
  return { date, minutes: h * 60 + m };
}

function toMinutes(time: string): number {
  const [h, m] = time.slice(0, 5).split(':').map(Number);
  return h * 60 + m;
}

function inQuietWindow(start: string, end: string, nowMinutes: number): boolean {
  const s = toMinutes(start);
  const e = toMinutes(end);
  if (s === e) return false;
  if (s < e) return nowMinutes >= s && nowMinutes < e;
  return nowMinutes >= s || nowMinutes < e;
}

function quietEndIso(end: string): string {
  const now = localNow();
  const e = toMinutes(end);
  const s = toMinutes('00:00');
  const date = e > s || now.minutes < e ? now.date : ymd(addDays(utcDate(now.date), 1));
  const normalized = end.length === 5 ? `${end}:00` : end;
  return fromZonedTime(`${date}T${normalized}`, TZ).toISOString();
}

async function getRule(table: 'recurrence_rules' | 'task_recurrence_rules', id: string | null): Promise<RecurrenceRule | null> {
  if (!id) return null;
  const { data } = await supabase.from(table).select('*').eq('id', id).maybeSingle();
  return data as RecurrenceRule | null;
}

async function loadTarget(r: ReminderRow): Promise<TargetInfo> {
  if (r.target_type === 'event') {
    const { data: ev } = await supabase.from('events').select('id,title,start_at,recurrence_rule_id').eq('id', r.target_id).maybeSingle();
    const rule = await getRule('recurrence_rules', ev?.recurrence_rule_id ?? null);
    return {
      title: ev?.title ?? 'Evento',
      url: '/calendar',
      startIso: ev?.start_at ?? null,
      timeLocal: localTimeFromIso(ev?.start_at),
      rule,
      eventId: ev?.id ?? null,
    };
  }
  if (r.target_type === 'task') {
    const { data: task } = await supabase.from('tasks').select('id,title,due_at,due_time_local,recurrence_rule_id').eq('id', r.target_id).maybeSingle();
    const rule = await getRule('task_recurrence_rules', task?.recurrence_rule_id ?? null);
    const timeLocal = task?.due_time_local ? `${task.due_time_local.slice(0, 5)}:00` : localTimeFromIso(task?.due_at);
    return { title: task?.title ?? 'Tarea', url: '/tasks', startIso: task?.due_at ?? null, timeLocal, rule, eventId: null };
  }
  const { data: routine } = await supabase.from('routines').select('id,name,start_time_local,recurrence_rule_id').eq('id', r.target_id).maybeSingle();
  const rule = await getRule('recurrence_rules', routine?.recurrence_rule_id ?? null);
  const timeLocal = routine?.start_time_local ? `${routine.start_time_local.slice(0, 5)}:00` : '09:00:00';
  return { title: routine?.name ?? 'Rutina', url: '/calendar', startIso: null, timeLocal, rule, eventId: null };
}

function currentOccurrenceYmd(r: ReminderRow): string | null {
  if (r.occurrence_date) return r.occurrence_date;
  if (!r.remind_at) return null;
  const start = new Date(new Date(r.remind_at).getTime() + r.minutes_before * 60_000);
  return formatInTimeZone(start, TZ, 'yyyy-MM-dd');
}

async function isOccurrenceAvailable(r: ReminderRow, target: TargetInfo, date: string): Promise<boolean> {
  if (target.eventId) {
    const { data } = await supabase.from('event_exceptions').select('is_cancelled').eq('event_id', target.eventId).eq('occurrence_date', date).maybeSingle();
    return !data?.is_cancelled;
  }
  if (r.target_type === 'task') {
    const { data } = await supabase.from('task_occurrences').select('status,postponed_to_date').eq('task_id', r.target_id).eq('occurrence_date', date).maybeSingle();
    return !data || (data.status === 'pending' && !data.postponed_to_date);
  }
  return true;
}

async function createNextReminder(r: ReminderRow, target: TargetInfo): Promise<boolean> {
  if (!target.rule) return false;
  let current = currentOccurrenceYmd(r);
  if (!current) return false;

  for (let i = 0; i < 370; i += 1) {
    const next = nextMatch(current, target.rule);
    if (!next) return false;
    current = next;
    if (!(await isOccurrenceAvailable(r, target, next))) continue;

    const timeLocal = target.eventId
      ? await (async () => {
          const { data } = await supabase.from('event_exceptions').select('override_start_at').eq('event_id', target.eventId).eq('occurrence_date', next).maybeSingle();
          return data?.override_start_at ? localTimeFromIso(data.override_start_at) : target.timeLocal;
        })()
      : target.timeLocal;
    const startIso = combineLocal(next, timeLocal);
    const remindAt = new Date(new Date(startIso).getTime() - r.minutes_before * 60_000).toISOString();
    const { error } = await supabase.from('reminders').insert({
      user_id: r.user_id,
      target_type: r.target_type,
      target_id: r.target_id,
      minutes_before: r.minutes_before,
      remind_at: remindAt,
      occurrence_date: next,
      channel: r.channel,
      is_enabled: true,
    });
    return !error;
  }
  return false;
}

Deno.serve(async () => {
  const nowIso = new Date().toISOString();
  const in5 = new Date(Date.now() + 5 * 60_000).toISOString();

  const { data: reminders, error } = await supabase
    .from('reminders')
    .select('*')
    .eq('is_enabled', true)
    .is('last_sent_at', null)
    .lte('remind_at', in5)
    .order('remind_at', { ascending: true })
    .limit(50);

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });

  let sent = 0;
  let quietSkipped = 0;
  let recurringCreated = 0;

  for (const raw of reminders ?? []) {
    const r = raw as ReminderRow;
    const { data: quiet } = await supabase.from('notification_quiet_hours').select('*').eq('user_id', r.user_id).maybeSingle();
    if (quiet?.is_enabled && inQuietWindow(quiet.start_local, quiet.end_local, localNow().minutes)) {
      await supabase.from('reminders').update({ remind_at: quietEndIso(quiet.end_local) }).eq('id', r.id);
      quietSkipped += 1;
      continue;
    }

    const { data: prefs } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', r.user_id)
      .eq('type', r.target_type)
      .maybeSingle();
    if (prefs && prefs.enabled === false) continue;

    const target = await loadTarget(r);
    const soundKey = prefs?.sound_key ?? 'bubble';
    const payload = JSON.stringify({
      title: target.title,
      body: `Recordatorio: ${target.title}`,
      url: target.url,
      sound: soundKey,
      tag: `${r.target_type}:${r.target_id}:${r.occurrence_date ?? ''}`,
    });

    const { data: subs } = await supabase.from('push_subscriptions').select('*').eq('user_id', r.user_id).eq('is_active', true);
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          payload,
        );
        sent += 1;
        await supabase.from('notification_log').insert({
          user_id: r.user_id,
          type: r.target_type,
          target_type: r.target_type,
          target_id: r.target_id,
          title: target.title,
          body: `Recordatorio: ${target.title}`,
          status: 'sent',
        });
      } catch (e) {
        await supabase.from('notification_log').insert({
          user_id: r.user_id,
          type: r.target_type,
          target_type: r.target_type,
          target_id: r.target_id,
          title: target.title,
          body: 'Push failed',
          status: 'failed',
          error: String(e),
        });
      }
    }

    await supabase.from('reminders').update({ last_sent_at: nowIso }).eq('id', r.id);
    if (await createNextReminder(r, target)) recurringCreated += 1;
  }

  return new Response(
    JSON.stringify({ ok: true, processed: reminders?.length ?? 0, sent, quietSkipped, recurringCreated }),
    { headers: { 'Content-Type': 'application/json' } },
  );
});
