import { addDays, differenceInCalendarDays, endOfMonth, getDay, isAfter, isBefore, parseISO, startOfDay } from 'date-fns';
import type { EventException, EventRecord, RecurrenceRule, CalendarOccurrence, Routine, CalendarTask } from '@/features/calendar/types';

function toDate(dateStr: string): Date {
  return startOfDay(parseISO(dateStr));
}

function inRange(day: Date, start: Date, end: Date) {
  return !isBefore(day, start) && !isAfter(day, end);
}

function matchesRule(day: Date, rule: RecurrenceRule): boolean {
  const start = toDate(rule.start_date);
  if (isBefore(day, start)) return false;
  if (rule.end_date && isAfter(day, toDate(rule.end_date))) return false;

  switch (rule.freq) {
    case 'daily':
      return differenceInCalendarDays(day, start) % Math.max(1, rule.interval) === 0;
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
    default:
      return false;
  }
}

function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function expandEventsInRange(events: EventRecord[], exceptions: EventException[], rangeStart: Date, rangeEnd: Date): CalendarOccurrence[] {
  const occ: CalendarOccurrence[] = [];
  const excMap = new Map<string, EventException>();
  for (const ex of exceptions) excMap.set(`${ex.event_id}|${ex.occurrence_date}`, ex);

  for (const event of events) {
    const baseStart = new Date(event.start_at);
    const baseEnd = new Date(event.end_at);
    const durationMs = Math.max(0, baseEnd.getTime() - baseStart.getTime());

    const pushOccurrence = (day: Date, isInstance: boolean) => {
      const dateStr = ymd(day);
      const ex = excMap.get(`${event.id}|${dateStr}`);
      if (ex?.is_cancelled) return;
      const startAt = ex?.override_start_at ? new Date(ex.override_start_at) : new Date(day.getFullYear(), day.getMonth(), day.getDate(), baseStart.getHours(), baseStart.getMinutes(), baseStart.getSeconds());
      const endAt = ex?.override_end_at ? new Date(ex.override_end_at) : new Date(startAt.getTime() + durationMs);
      if (isAfter(startAt, rangeEnd) || isBefore(endAt, rangeStart)) return;
      occ.push({
        kind: 'event',
        id: event.id,
        occurrenceDate: dateStr,
        title: ex?.override_title ?? event.title,
        description: ex?.override_description ?? event.description,
        startAt,
        endAt,
        color: ex?.override_color ?? event.color,
        isAllDay: event.is_all_day,
        sourceEvent: event,
        isRecurringInstance: isInstance,
      });
    };

    const rule = event.recurrence_rule;
    if (!rule) {
      if (!isAfter(baseStart, rangeEnd) && !isBefore(baseEnd, rangeStart)) {
        pushOccurrence(startOfDay(baseStart), false);
      }
      continue;
    }

    for (let day = startOfDay(rangeStart); !isAfter(day, rangeEnd); day = addDays(day, 1)) {
      if (matchesRule(day, rule)) pushOccurrence(day, true);
    }
  }
  return occ;
}

export function expandRoutinesInRange(routines: Routine[], rangeStart: Date, rangeEnd: Date): CalendarOccurrence[] {
  const occ: CalendarOccurrence[] = [];
  for (const routine of routines.filter((r) => r.is_active)) {
    const rule = routine.recurrence_rule;
    const [sh, sm] = routine.start_time_local.split(':').map(Number);
    const [eh, em] = (routine.end_time_local ?? routine.start_time_local).split(':').map(Number);
    for (let day = startOfDay(rangeStart); !isAfter(day, rangeEnd); day = addDays(day, 1)) {
      const shouldShow = rule ? matchesRule(day, rule) : true;
      if (!shouldShow) continue;
      const startAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), sh ?? 0, sm ?? 0);
      let endAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), eh ?? sh ?? 0, em ?? sm ?? 0);
      if (endAt <= startAt) endAt = addDays(endAt, 0); // same time -> point
      if (endAt < startAt) endAt = new Date(startAt.getTime() + 30 * 60 * 1000);
      if (isAfter(startAt, rangeEnd) || isBefore(endAt, rangeStart)) continue;
      occ.push({
        kind: 'routine',
        id: routine.id,
        occurrenceDate: ymd(day),
        title: routine.name,
        description: routine.description,
        startAt,
        endAt: endAt <= startAt ? new Date(startAt.getTime() + 30 * 60 * 1000) : endAt,
        color: routine.color,
        sourceRoutine: routine,
        isRecurringInstance: !!rule,
      });
    }
  }
  return occ;
}

export function taskToCalendarOccurrences(tasks: CalendarTask[], rangeStart: Date, rangeEnd: Date): CalendarOccurrence[] {
  const occ: CalendarOccurrence[] = [];
  for (const task of tasks) {
    if (!task.due_on) continue;
    const day = toDate(task.due_on);
    if (!inRange(day, startOfDay(rangeStart), startOfDay(rangeEnd))) continue;
    const [hh, mm] = (task.due_time_local ?? '09:00').split(':').map(Number);
    const startAt = task.due_at ? new Date(task.due_at) : new Date(day.getFullYear(), day.getMonth(), day.getDate(), hh ?? 9, mm ?? 0);
    const endAt = new Date(startAt.getTime() + 30 * 60 * 1000);
    occ.push({
      kind: 'task',
      id: task.id,
      occurrenceDate: task.due_on,
      title: task.title,
      description: task.notes,
      startAt,
      endAt,
      color: task.priority === 'urgent' ? '#fb7185' : task.priority === 'high' ? '#f59e0b' : '#a78bfa',
      sourceTask: task,
    });
  }
  return occ;
}

export function buildMonthGrid(anchor: Date): Date[] {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const startOffset = (getDay(first) + 6) % 7; // Monday start
  const gridStart = addDays(first, -startOffset);
  return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
}

export function startOfWeekMonday(date: Date): Date {
  const d = startOfDay(date);
  const offset = (getDay(d) + 6) % 7;
  return addDays(d, -offset);
}
