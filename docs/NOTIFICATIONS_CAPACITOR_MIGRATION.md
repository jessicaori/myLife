# Migración a Notificaciones Nativas (Capacitor) - My Life

## Objetivo
Mover la entrega de notificaciones a nativo manteniendo la misma lógica de datos/UI.

## Ya preparado
- Interfaz `NotificationService` (`src/features/notifications/NotificationService.ts`)
- Implementación web: `webPushNotificationService.ts`
- Preferencias en `notification_preferences`, suscripciones en `push_subscriptions`

## Pasos
1. Agregar Capacitor y plugins (`@capacitor/core`, `@capacitor/local-notifications`, opcional push).
2. Crear `capacitorNotificationService.ts` implementando la misma interfaz.
3. En `notifications/index.ts`, seleccionar implementación por plataforma (web/nativo).
4. Programar/cancelar notificaciones locales al sincronizar `reminders`.
5. Mapear `sound_key` a sonidos nativos/canales Android.
6. Mantener Web Push/Edge Function para web; en nativo preferir local notifications para recordatorios exactos.

## Limitación web actual
Con app cerrada, Web Push puede mostrar notificación, pero el sonido personalizado no es confiable; para alarmas/sonidos propios se requiere nativo.
