import { format, formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { toZonedTime } from 'date-fns-tz';

export const APP_TIMEZONE = 'America/La_Paz';

export function nowInLaPaz(): Date {
  return toZonedTime(new Date(), APP_TIMEZONE);
}

export function formatDate(date: Date | string, pattern = 'dd/MM/yyyy'): string {
  const value = typeof date === 'string' ? new Date(date) : date;
  return format(toZonedTime(value, APP_TIMEZONE), pattern, { locale: es });
}

export function formatDateTime(date: Date | string, pattern = "dd/MM/yyyy HH:mm"): string {
  return formatDate(date, pattern);
}

export function formatRelative(date: Date | string): string {
  const value = typeof date === 'string' ? new Date(date) : date;
  return formatDistanceToNow(value, { addSuffix: true, locale: es });
}
