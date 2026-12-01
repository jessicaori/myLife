import { differenceInCalendarDays, parseISO, startOfDay, subDays } from 'date-fns';
import type { TaskOccurrence } from '@/features/tasks/types';
import { ymd } from './recurrence';

type Occ = Pick<TaskOccurrence, 'task_id' | 'occurrence_date' | 'status' | 'completed_at'>;

export function computeStreaks(occurrences: Occ[], taskId?: string) {
  const filtered = taskId ? occurrences.filter((o) => o.task_id === taskId) : occurrences;
  const byDate = new Map<string, { done: number; total: number }>();
  for (const o of filtered) {
    const entry = byDate.get(o.occurrence_date) ?? { done: 0, total: 0 };
    entry.total += 1;
    if (o.status === 'done') entry.done += 1;
    byDate.set(o.occurrence_date, entry);
  }
  const doneDates = Array.from(byDate.entries()).filter(([, v]) => v.done > 0).map(([d]) => d).sort();
  if (doneDates.length === 0) return { current: 0, best: 0 };

  let best = 1;
  let run = 1;
  for (let i = 1; i < doneDates.length; i++) {
    const prev = parseISO(doneDates[i - 1]!);
    const cur = parseISO(doneDates[i]!);
    if (differenceInCalendarDays(cur, prev) === 1) run += 1;
    else run = 1;
    if (run > best) best = run;
  }

  // current streak ending today or yesterday
  const today = ymd(startOfDay(new Date()));
  const yesterday = ymd(subDays(startOfDay(new Date()), 1));
  const set = new Set(doneDates);
  let anchor = set.has(today) ? today : set.has(yesterday) ? yesterday : null;
  let current = 0;
  while (anchor && set.has(anchor)) {
    current += 1;
    anchor = ymd(subDays(parseISO(anchor), 1));
  }
  return { current, best };
}

export function completionRate(occurrences: Occ[], from: string, to: string) {
  const inRange = occurrences.filter((o) => o.occurrence_date >= from && o.occurrence_date <= to);
  const total = inRange.length;
  const done = inRange.filter((o) => o.status === 'done').length;
  return { total, done, rate: total ? (done / total) * 100 : 0 };
}

export function completionByWeekday(occurrences: Occ[]) {
  const labels = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const buckets = Array.from({ length: 7 }, () => ({ done: 0, total: 0 }));
  for (const o of occurrences) {
    const day = parseISO(o.occurrence_date).getDay();
    buckets[day]!.total += 1;
    if (o.status === 'done') buckets[day]!.done += 1;
  }
  return labels.map((label, i) => ({ label, ...buckets[i]!, rate: buckets[i]!.total ? (buckets[i]!.done / buckets[i]!.total) * 100 : 0 }));
}

export function completionByHour(occurrences: Occ[]) {
  const buckets = Array.from({ length: 24 }, (_, h) => ({ hour: h, count: 0 }));
  for (const o of occurrences) {
    if (o.status === 'done' && o.completed_at) {
      const h = new Date(o.completed_at).getHours();
      buckets[h]!.count += 1;
    }
  }
  return buckets;
}
