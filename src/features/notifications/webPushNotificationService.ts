import { env } from '@/core/config/env';
import { supabase } from '@/core/lib/supabase';
import type { AppNotificationPayload, NotificationService } from './NotificationService';
import { playNotificationSound } from './lib/sounds';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) output[i] = raw.charCodeAt(i);
  return output;
}

async function getReadyRegistration(timeoutMs = 8000): Promise<ServiceWorkerRegistration> {
  if (!('serviceWorker' in navigator)) throw new Error('Service worker no soportado.');
  const reg = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Service worker no listo. Prueba con npm run build && npm run preview.')), timeoutMs)),
  ]);
  return reg;
}

export class WebPushNotificationService implements NotificationService {
  isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
  }

  getPermission(): NotificationPermission | 'unsupported' {
    if (!this.isSupported()) return 'unsupported';
    return Notification.permission;
  }

  async requestPermission(): Promise<NotificationPermission | 'unsupported'> {
    if (!this.isSupported()) return 'unsupported';
    return Notification.requestPermission();
  }

  async subscribe(): Promise<{ ok: boolean; message: string }> {
    try {
      if (!this.isSupported()) return { ok: false, message: 'Este navegador no soporta Web Push.' };
      if (!env.VITE_VAPID_PUBLIC_KEY) return { ok: false, message: 'Falta VITE_VAPID_PUBLIC_KEY en .env.' };
      const permission = await this.requestPermission();
      if (permission !== 'granted') return { ok: false, message: 'Permiso de notificaciones no concedido.' };

      const reg = await getReadyRegistration();
      const existing = await reg.pushManager.getSubscription();
      const sub = existing ?? await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(env.VITE_VAPID_PUBLIC_KEY) as BufferSource,
      });

      const json = sub.toJSON();
      const endpoint = sub.endpoint;
      const p256dh = json.keys?.p256dh;
      const auth = json.keys?.auth;
      if (!p256dh || !auth) return { ok: false, message: 'No se pudieron leer las claves de suscripción.' };

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { ok: false, message: 'No hay sesión activa.' };

      const { error } = await supabase.from('push_subscriptions').upsert({
        user_id: user.id, endpoint, p256dh, auth, user_agent: navigator.userAgent, is_active: true,
      }, { onConflict: 'user_id,endpoint' });
      if (error) return { ok: false, message: error.message };
      return { ok: true, message: 'Suscripción push guardada.' };
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : 'Error al activar Web Push.' };
    }
  }

  async unsubscribe(): Promise<{ ok: boolean; message: string }> {
    try {
      if (!this.isSupported()) return { ok: false, message: 'Web Push no soportado.' };
      const reg = await getReadyRegistration();
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        const endpoint = sub.endpoint;
        await sub.unsubscribe();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) await supabase.from('push_subscriptions').update({ is_active: false }).eq('user_id', user.id).eq('endpoint', endpoint);
      }
      return { ok: true, message: 'Suscripción desactivada.' };
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : 'Error al desactivar Web Push.' };
    }
  }

  async showLocal(payload: AppNotificationPayload): Promise<void> {
    if (!this.isSupported()) return;
    if (Notification.permission !== 'granted') return;
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) {
      await reg.showNotification(payload.title, {
        body: payload.body,
        tag: payload.tag,
        data: { url: payload.url, kind: payload.kind, ...payload.data },
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
      });
      return;
    }
    new Notification(payload.title, { body: payload.body, tag: payload.tag });
  }

  async playSound(soundKey: string): Promise<void> {
    await playNotificationSound(soundKey);
  }
}

export const notificationService: NotificationService = new WebPushNotificationService();
