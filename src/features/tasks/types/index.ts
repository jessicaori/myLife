export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskOccurrenceStatus = 'pending' | 'done' | 'skipped';
export type RecurrenceFreq = 'daily' | 'weekly' | 'monthly' | 'interval';

export interface TaskList {
  id: string;
  user_id: string;
  name: string;
  color: string;
  icon: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TaskRecurrenceRule {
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

export interface Task {
  id: string;
  user_id: string;
  list_id: string | null;
  title: string;
  notes: string | null;
  priority: TaskPriority;
  due_at: string | null;
  due_on: string | null;
  due_time_local: string | null;
  recurrence_rule_id: string | null;
  is_recurring: boolean;
  is_archived: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  recurrence_rule?: TaskRecurrenceRule | null;
  list?: TaskList | null;
  subtasks?: Subtask[];
  tags?: Tag[];
}

export interface TaskOccurrence {
  id: string;
  user_id: string;
  task_id: string;
  occurrence_date: string;
  status: TaskOccurrenceStatus;
  completed_at: string | null;
  skipped_at: string | null;
  postponed_to_date: string | null;
  created_at: string;
  updated_at: string;
  task?: Task;
}

export interface Subtask {
  id: string;
  user_id: string;
  task_id: string;
  title: string;
  is_done: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Tag {
  id: string;
  user_id: string;
  name: string;
  color: string;
  created_at: string;
  updated_at: string;
}
