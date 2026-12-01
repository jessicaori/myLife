export type NotificationKind = 'event' | 'routine' | 'task' | 'finance';

export interface AppNotificationPayload {
  kind: NotificationKind;
  title: string;
  body: string;
  url?: string;
  tag?: string;
  data?: Record<string, unknown>;
}

export interface NotificationService {
  isSupported(): boolean;
  getPermission(): NotificationPermission | 'unsupported';
  requestPermission(): Promise<NotificationPermission | 'unsupported'>;
  subscribe(): Promise<{ ok: boolean; message: string }>;
  unsubscribe(): Promise<{ ok: boolean; message: string }>;
  showLocal(payload: AppNotificationPayload): Promise<void>;
  playSound(soundKey: string): Promise<void>;
}
