export type RecurrenceFreq = 'daily' | 'weekly' | 'monthly' | 'interval';
export type ReminderTargetType = 'event' | 'task' | 'routine';

export interface RecurrenceRule {
  id: string;
  user_id: string;
  freq: RecurrenceFreq;
  interval: number;
  byweekday: number[] | null;
  monthday: number | null;
  start_date: string;
  end_date: string | null;
  tz: string;
  created_at: string;
  updated_at: string;
}

export interface EventRecord {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  start_at: string;
  end_at: string;
  start_on: string;
  end_on: string;
  color: string;
  category: string | null;
  recurrence_rule_id: string | null;
  routine_id: string | null;
  is_all_day: boolean;
  created_at: string;
  updated_at: string;
  recurrence_rule?: RecurrenceRule | null;
}

export interface EventException {
  id: string;
  user_id: string;
  event_id: string;
  occurrence_date: string;
  is_cancelled: boolean;
  override_start_at: string | null;
  override_end_at: string | null;
  override_title: string | null;
  override_description: string | null;
  override_color: string | null;
  created_at: string;
  updated_at: string;
}

export interface Reminder {
  id: string;
  user_id: string;
  target_type: ReminderTargetType;
  target_id: string;
  minutes_before: number;
  remind_at: string | null;
  occurrence_date: string | null;
  channel: 'push' | 'in_app';
  is_enabled: boolean;
  last_sent_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Routine {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  start_time_local: string;
  end_time_local: string | null;
  color: string;
  is_active: boolean;
  recurrence_rule_id: string | null;
  created_at: string;
  updated_at: string;
  recurrence_rule?: RecurrenceRule | null;
}

export interface CalendarTask {
  id: string;
  title: string;
  notes: string | null;
  due_at: string | null;
  due_on: string | null;
  due_time_local: string | null;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  is_recurring: boolean;
}

export interface CalendarOccurrence {
  kind: 'event' | 'task' | 'routine';
  id: string; // source id
  occurrenceDate: string; // YYYY-MM-DD
  title: string;
  description?: string | null;
  startAt: Date;
  endAt: Date;
  color: string;
  isAllDay?: boolean;
  sourceEvent?: EventRecord;
  sourceTask?: CalendarTask;
  sourceRoutine?: Routine;
  isRecurringInstance?: boolean;
}

export type CalendarView = 'week' | 'day' | 'month';
