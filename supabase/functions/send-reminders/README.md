# send-reminders (Supabase Edge Function)

## Secrets requeridos
- `VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY`
- `VAPID_SUBJECT` (ej. `mailto:tu-correo@ejemplo.com`)

`SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` normalmente ya los inyecta Supabase en Edge Functions.

## 1) SQL previo
Ejecuta en Supabase SQL Editor:

```sql
-- Copia el contenido de supabase/migrations/phase4_quiet_hours.sql
```

Esa migración crea `public.notification_quiet_hours` con RLS para horas silenciosas.

## 2) Deploy
```bash
npx supabase functions deploy send-reminders --no-verify-jwt
npx supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:tu-correo@ejemplo.com
```

## 3) Cron (pg_cron + pg_net)
Ejecutar en SQL Editor:

```sql
select cron.unschedule('send-reminders-every-5-min');

select cron.schedule(
  'send-reminders-every-5-min',
  '*/5 * * * *',
  $$
  select net.http_post(
    url:='https://vheyxabidutauinshygu.supabase.co/functions/v1/send-reminders',
    headers:=jsonb_build_object('Content-Type','application/json'),
    body:='{}'::jsonb,
    timeout_milliseconds:=15000
  );
  $$
);
```

## Qué hace ahora
- Envía recordatorios con `remind_at <= now+5min` y `last_sent_at is null`.
- Usa `notification_preferences` para activar/desactivar por tipo y elegir sonido en el payload.
- Respeta `notification_quiet_hours` en `America/La_Paz`: si está en el rango, reprograma el aviso al terminar el rango.
- Registra en `notification_log` cada envío (`status = sent`) y cada fallo (`status = failed`).
- Si el evento/tarea es recurrente, crea automáticamente el siguiente recordatorio usando `recurrence_rules` o `task_recurrence_rules`, con `occurrence_date`.
- Respeta excepciones canceladas de eventos y ocurrencias de tareas omitidas/postergadas.

## Nota
`--no-verify-jwt` es para que el cron pueda invocar la función sin JWT. Para mayor seguridad se puede añadir una cabecera secreta compartida y validarla dentro de la función.
