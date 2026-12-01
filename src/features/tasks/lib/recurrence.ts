import { addDays, differenceInCalendarDays, endOfMonth, getDay, isAfter, isBefore, parseISO, startOfDay } from 'date-fns';
import type { TaskRecurrenceRule } from '@/features/tasks/types';

function toDate(dateStr: string): Date { return startOfDay(parseISO(dateStr)); }

export function matchesTaskRule(day: Date, rule: TaskRecurrenceRule): boolean {
  const start = toDate(rule.start_date);
  if (isBefore(day, start)) return false;
  if (rule.end_date && isAfter(day, toDate(rule.end_date))) return false;
  switch (rule.freq) {
    case 'daily':
    case 'interval':
      return differenceInCalendarDays(day, start) % Math.max(1, rule.interval) === 0;
    case 'weekly': {
      const weeksDiff = Math.floor(differenceInCalendarDays(day, start) / 7);
      if (weeksDiff % Math.max(1, rule.interval) !== 0) return false;
      const days = rule.byweekday && rule.byweekday.length > 0 ? rule.byweekday : [getDay(start)];
      return days.includes(getDay(day));
    }
    case 'monthly': {
      const monthsDiff = (day.getFullYear() - start.getFullYear()) * 12 + (day.getMonth() - start.getMonth());
      if (monthsDiff < 0 || monthsDiff % Math.max(1, rule.interval) !== 0) return false;
      const targetDay = rule.monthday ?? start.getDate();
      const lastDay = endOfMonth(day).getDate();
      return day.getDate() === Math.min(targetDay, lastDay);
    }
    default: return false;
  }
}

export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function eachDay(from: Date, to: Date): Date[] {
  const days: Date[] = [];
  for (let d = startOfDay(from); !isAfter(d, to); d = addDays(d, 1)) days.push(d);
  return days;
}
